using System.Security.Cryptography;
using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Auth.DTOs;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Auth.Commands.Register;

public class RegisterCommandHandler(
    IUserRepository userRepository,
    IRepository<Role> roleRepository,
    IApplicationDbContext context,
    IEmailService emailService,
    IUnitOfWork unitOfWork
) : IRequestHandler<RegisterCommand, RegisterResponseDto>
{
    public async Task<RegisterResponseDto> Handle(RegisterCommand request, CancellationToken cancellationToken)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var isExisted = await userRepository.IsUsernameOrEmailExistedAsync(request.Username, normalizedEmail, cancellationToken);

        if (isExisted)
            throw new InvalidOperationException("Username hoặc Email đã được sử dụng!");

        var volunteerRole = (await roleRepository.FindAsync(r => r.Code == "VOLUNTEER", cancellationToken))
            .FirstOrDefault();

        if (volunteerRole == null)
            throw new InvalidOperationException("Vai trò của tình nguyện viên không tồn tại!");

        var now = DateTimeOffset.UtcNow;

        // Tạo tài khoản ở trạng thái chưa xác thực email; chỉ liên kết hồ sơ Volunteer sau khi bấm link xác thực
        var newUser = new User
        {
            Id = Guid.NewGuid(),
            OrganizationId = request.OrganizationId,
            Username = request.Username.Trim(),
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            IsActive = true,
            IsEmailVerified = false,
            LastLoginAt = now,
            UserRoles = new List<UserRole>
            {
                new UserRole { RoleId = volunteerRole.Id }
            }
        };

        var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');

        var verificationToken = new EmailVerificationToken
        {
            Id = Guid.NewGuid(),
            UserId = newUser.Id,
            Token = rawToken,
            ExpiresAt = now.AddHours(24),
            IsUsed = false,
            CreatedAt = now
        };

        await userRepository.AddAsync(newUser, cancellationToken);
        await context.EmailVerificationTokens.AddAsync(verificationToken, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await emailService.SendEmailVerificationLinkAsync(newUser.Email, rawToken, cancellationToken);

        return new RegisterResponseDto(
            newUser.Id,
            newUser.Email
        );
    }
}
