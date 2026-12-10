using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Auth.DTOs;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Auth.Commands.Login;

public sealed class LoginCommandHandler(
    IUserRepository userRepository,
    IApplicationDbContext context,
    IUnitOfWork unitOfWork,
    IPasswordHasher passwordHasher,
    IRepository<RefreshToken> refreshTokenRepository,
    IJwtTokenGenerator jwtTokenGenerator
    ) : IRequestHandler<LoginCommand, LoginResponseDto>
{
    public async Task<LoginResponseDto> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        // tìm người dùng theo username hoặc email
        var user = await userRepository.GetByUserNameOrEmailAsync(request.UsernameOrEmail, cancellationToken);

        if (user == null || !passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Tài khoản không tồn tại hoặc mật khẩu không chính xác!");

        if (!user.IsActive) 
            throw new UnauthorizedAccessException("Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ ban quản trị!");

        if (!user.IsEmailVerified)
            throw new UnauthorizedAccessException("Tài khoản của bạn chưa xác thực email. Vui lòng kiểm tra hộp thư và bấm vào đường link xác thực!");

        // lấy danh sách tên role
        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();

        // tạo JWT token
        var token = jwtTokenGenerator.GenerateToken(user, roles, user.Organization.Name);

        var refreshTokenString = jwtTokenGenerator.GenerateRefreshToken();

        var refreshToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = refreshTokenString,
            ExpiresAt = DateTimeOffset.UtcNow.AddDays(7), // Hạn 7 ngày
            IsRevoked = false
        };

        await refreshTokenRepository.AddAsync(refreshToken, cancellationToken);

        // cập nhật thời gian đăng nhập gần nhất
        user.LastLoginAt = DateTimeOffset.UtcNow;
        //await unitOfWork.SaveChangeAsync(cancellationToken);
        try
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch (Microsoft.EntityFrameworkCore.DbUpdateException ex)
        {
            // Bắt và in thẳng lỗi từ PostgreSQL ra
            throw new Exception(ex.InnerException?.Message ?? ex.Message);
        }

        var fullName = await context.Volunteers
            .AsNoTracking()
            .Where(v => v.UserId == user.Id)
            .Select(v => v.FullName)
            .FirstOrDefaultAsync(cancellationToken)
            ?? await context.StaffProfiles
                .AsNoTracking()
                .Where(s => s.UserId == user.Id)
                .Select(s => s.FullName)
                .FirstOrDefaultAsync(cancellationToken);

        // trả kết về DTO kết quả
        return new LoginResponseDto(
            AccessToken: token,
            RefreshToken: refreshTokenString,
            TokenType: "Bearer",
            ExpiresIn: 24 * 60 * 60,
            User: new UserInfo(
                user.Id,
                user.Username,
                user.Email,
                user.AvatarUrl,
                user.Organization.Id,
                user.Organization.Name,
                roles,
                string.IsNullOrWhiteSpace(fullName) ? null : fullName.Trim()
            )
        );
    }
}
