using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Activities.Commands.PublishActivity;

public class PublishActivityCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IActivityRepository activityRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<PublishActivityCommand, string>
{
    public async Task<string> Handle(PublishActivityCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng hiện tại.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var activity = await activityRepository.GetByIdAsync(request.ActivityId, cancellationToken)
            ?? throw new KeyNotFoundException("Hoạt động không tồn tại.");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();
        if (!roles.Contains("SUPER_ADMIN"))
        {
            if (!roles.Contains("ORGANIZATION_ADMIN"))
                throw new UnauthorizedAccessException("Bạn không có quyền công bố hoạt động này.");

            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(activity.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền công bố hoạt động của đơn vị khác.");
        }

        if (activity.Status != "APPROVED")
            throw new InvalidOperationException("Chỉ có thể công bố hoạt động đã được cấp trên phê duyệt (APPROVED).");

        var now = DateTimeOffset.UtcNow;
        activity.Status = activity.EndTime <= now
            ? "COMPLETED"
            : (activity.StartTime <= now ? "ONGOING" : "OPEN");
        activity.UpdatedAt = now;

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return activity.Status;
    }
}
