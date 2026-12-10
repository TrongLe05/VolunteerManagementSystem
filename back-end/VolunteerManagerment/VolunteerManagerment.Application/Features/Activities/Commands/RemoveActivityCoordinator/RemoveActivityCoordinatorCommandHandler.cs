using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Activities.Commands.RemoveActivityCoordinator;

public class RemoveActivityCoordinatorCommandHandler(
    IApplicationDbContext context,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IActivityRepository activityRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<RemoveActivityCoordinatorCommand, bool>
{
    public async Task<bool> Handle(RemoveActivityCoordinatorCommand request, CancellationToken cancellationToken)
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
                throw new UnauthorizedAccessException("Bạn không có quyền thu hồi ủy quyền điểm danh.");

            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(currentUser.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(activity.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền thu hồi ủy quyền cho hoạt động của đơn vị khác.");
        }

        var coordinator = await context.ActivityCoordinators
            .FirstOrDefaultAsync(ac => ac.ActivityId == request.ActivityId && ac.UserId == request.UserId, cancellationToken)
            ?? throw new KeyNotFoundException("Không tìm thấy phân công ủy quyền điểm danh này.");

        context.ActivityCoordinators.Remove(coordinator);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return true;
    }
}
