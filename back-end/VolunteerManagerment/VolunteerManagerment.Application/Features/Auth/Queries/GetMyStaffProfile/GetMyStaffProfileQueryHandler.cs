using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Auth.DTOs;

namespace VolunteerManagerment.Application.Features.Auth.Queries.GetMyStaffProfile;

public class GetMyStaffProfileQueryHandler(
    IApplicationDbContext context,
    IUserRepository userRepository,
    ICurrentUserService currentUserService
) : IRequestHandler<GetMyStaffProfileQuery, StaffProfileDto>
{
    public async Task<StaffProfileDto> Handle(GetMyStaffProfileQuery request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng hiện tại.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại trong hệ thống.");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();

        var staffProfile = await context.StaffProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == user.Id, cancellationToken);

        return new StaffProfileDto(
            Id: staffProfile?.Id,
            UserId: user.Id,
            Username: user.Username,
            Email: user.Email,
            AvatarUrl: user.AvatarUrl,
            OrganizationId: user.OrganizationId,
            OrganizationName: user.Organization.Name,
            Roles: roles,
            FullName: staffProfile?.FullName ?? user.Username,
            StaffCode: staffProfile?.StaffCode,
            Position: staffProfile?.Position,
            Phone: staffProfile?.Phone,
            IsActive: user.IsActive,
            UpdatedAt: staffProfile?.UpdatedAt ?? user.UpdatedAt
        );
    }
}
