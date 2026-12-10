using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Auth.DTOs;

namespace VolunteerManagerment.Application.Features.Auth.Query.GetMe;

public class GetMeQueryHandler(
    IUserRepository userRepository,
    IApplicationDbContext context,
    ICurrentUserService currentUserService
) : IRequestHandler<GetMeQuery, GetMeResponseDto>
{
    public async Task<GetMeResponseDto> Handle(GetMeQuery request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại trong hệ thống.");

        if (!user.IsActive)
            throw new UnauthorizedAccessException("Tài khoản đã bị vô hiệu hóa!");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();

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

        return new GetMeResponseDto(
            user.Id,
            user.Username,
            user.Email,
            user.OrganizationId,
            user.Organization.Name,
            user.AvatarUrl ?? string.Empty,
            roles,
            string.IsNullOrWhiteSpace(fullName) ? null : fullName.Trim()
        );
    }
}
