using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Activities.DTOs;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Activities.Commands.AssignActivityCoordinator;

public class AssignActivityCoordinatorCommandHandler(
    IApplicationDbContext context,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IActivityRepository activityRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<AssignActivityCoordinatorCommand, ActivityCoordinatorDto>
{
    public async Task<ActivityCoordinatorDto> Handle(AssignActivityCoordinatorCommand request, CancellationToken cancellationToken)
    {
        var currentUserId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng hiện tại.");

        var currentUser = await userRepository.GetByIdWithDetailsAsync(currentUserId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var activity = await activityRepository.GetByIdAsync(request.ActivityId, cancellationToken)
            ?? throw new KeyNotFoundException("Hoạt động không tồn tại.");

        var roles = currentUser.UserRoles.Select(ur => ur.Role.Code).ToList();
        if (!roles.Contains("SUPER_ADMIN"))
        {
            if (!roles.Contains("ORGANIZATION_ADMIN"))
                throw new UnauthorizedAccessException("Bạn không có quyền ủy quyền điểm danh cho hoạt động này.");

            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(currentUser.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(activity.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền ủy quyền điểm danh cho hoạt động của đơn vị khác.");
        }

        User? targetUser = null;
        var usersQuery = context.Users
            .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role);

        if (request.UserId.HasValue && request.UserId.Value != Guid.Empty)
        {
            targetUser = await usersQuery.FirstOrDefaultAsync(u => u.Id == request.UserId.Value, cancellationToken);
        }
        else if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            targetUser = await usersQuery.FirstOrDefaultAsync(
                u => u.Email.ToLower() == normalizedEmail || u.Username.ToLower() == normalizedEmail,
                cancellationToken);
        }

        if (targetUser is null)
            throw new KeyNotFoundException("Không tìm thấy tài khoản người dùng cần ủy quyền.");

        if (!targetUser.IsActive)
            throw new InvalidOperationException("Không thể ủy quyền cho tài khoản đang bị vô hiệu hóa.");

        var isTargetStaff = targetUser.UserRoles.Any(ur => ur.Role.Code == "STAFF");
        if (!isTargetStaff)
            throw new InvalidOperationException("Chỉ có thể ủy quyền điểm danh cho tài khoản có vai trò STAFF.");

        var activityOrgTree = await organizationRepository.GetSubOrganizationIdsAsync(activity.OrganizationId, cancellationToken);
        if (!activityOrgTree.Contains(targetUser.OrganizationId))
            throw new InvalidOperationException("Chỉ có thể ủy quyền cho tài khoản STAFF thuộc đơn vị tổ chức hoạt động này hoặc các đơn vị trực thuộc.");

        var alreadyAssigned = await context.ActivityCoordinators
            .AnyAsync(ac => ac.ActivityId == activity.Id && ac.UserId == targetUser.Id, cancellationToken);

        if (alreadyAssigned)
            throw new InvalidOperationException("Tài khoản này đã được ủy quyền phụ trách điểm danh cho hoạt động này.");

        var now = DateTimeOffset.UtcNow;
        var coordinator = new ActivityCoordinator
        {
            ActivityId = activity.Id,
            UserId = targetUser.Id,
            AssignedBy = currentUserId,
            AssignedAt = now
        };

        await context.ActivityCoordinators.AddAsync(coordinator, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var targetFullName = await context.StaffProfiles
            .AsNoTracking()
            .Where(s => s.UserId == targetUser.Id)
            .Select(s => s.FullName)
            .FirstOrDefaultAsync(cancellationToken);

        return new ActivityCoordinatorDto(
            UserId: targetUser.Id,
            Username: targetUser.Username,
            Email: targetUser.Email,
            FullName: targetFullName,
            AssignedBy: currentUserId,
            AssignedByName: currentUser.Username,
            AssignedAt: now
        );
    }
}
