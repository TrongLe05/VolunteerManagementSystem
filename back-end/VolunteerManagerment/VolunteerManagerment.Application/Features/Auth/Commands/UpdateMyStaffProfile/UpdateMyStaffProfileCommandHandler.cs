using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Auth.DTOs;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Auth.Commands.UpdateMyStaffProfile;

public class UpdateMyStaffProfileCommandHandler(
    IApplicationDbContext context,
    IUserRepository userRepository,
    ICurrentUserService currentUserService,
    IUnitOfWork unitOfWork
) : IRequestHandler<UpdateMyStaffProfileCommand, StaffProfileDto>
{
    public async Task<StaffProfileDto> Handle(UpdateMyStaffProfileCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng hiện tại.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại trong hệ thống.");

        if (string.IsNullOrWhiteSpace(request.FullName))
            throw new InvalidOperationException("Họ và tên không được để trống.");

        var now = DateTimeOffset.UtcNow;
        var staffProfile = await context.StaffProfiles
            .FirstOrDefaultAsync(s => s.UserId == user.Id, cancellationToken);

        if (staffProfile is null)
        {
            staffProfile = new StaffProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                OrganizationId = user.OrganizationId,
                FullName = request.FullName.Trim(),
                StaffCode = string.IsNullOrWhiteSpace(request.StaffCode) ? null : request.StaffCode.Trim(),
                Position = string.IsNullOrWhiteSpace(request.Position) ? null : request.Position.Trim(),
                Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
                IsActive = user.IsActive,
                CreatedAt = now,
                UpdatedAt = now
            };
            await context.StaffProfiles.AddAsync(staffProfile, cancellationToken);
        }
        else
        {
            staffProfile.FullName = request.FullName.Trim();
            staffProfile.StaffCode = string.IsNullOrWhiteSpace(request.StaffCode) ? null : request.StaffCode.Trim();
            staffProfile.Position = string.IsNullOrWhiteSpace(request.Position) ? null : request.Position.Trim();
            staffProfile.Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
            staffProfile.OrganizationId = user.OrganizationId;
            staffProfile.IsActive = user.IsActive;
            staffProfile.UpdatedAt = now;
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();

        return new StaffProfileDto(
            Id: staffProfile.Id,
            UserId: user.Id,
            Username: user.Username,
            Email: user.Email,
            AvatarUrl: user.AvatarUrl,
            OrganizationId: user.OrganizationId,
            OrganizationName: user.Organization.Name,
            Roles: roles,
            FullName: staffProfile.FullName,
            StaffCode: staffProfile.StaffCode,
            Position: staffProfile.Position,
            Phone: staffProfile.Phone,
            IsActive: user.IsActive,
            UpdatedAt: staffProfile.UpdatedAt
        );
    }
}
