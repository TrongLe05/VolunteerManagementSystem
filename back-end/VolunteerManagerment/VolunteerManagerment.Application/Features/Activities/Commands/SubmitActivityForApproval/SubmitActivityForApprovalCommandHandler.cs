using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Activities.Commands.SubmitActivityForApproval;

public class SubmitActivityForApprovalCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IActivityRepository activityRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<SubmitActivityForApprovalCommand, bool>
{
    public async Task<bool> Handle(SubmitActivityForApprovalCommand request, CancellationToken cancellationToken)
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
                throw new UnauthorizedAccessException("Bạn không có quyền trình duyệt hoạt động.");

            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(activity.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền trình duyệt hoạt động của đơn vị này.");
        }

        if (activity.Status is not ("DRAFT" or "REJECTED"))
            throw new InvalidOperationException("Chỉ có thể trình duyệt hoạt động đang ở trạng thái Nháp (DRAFT) hoặc Bị từ chối (REJECTED).");

        var now = DateTimeOffset.UtcNow;
        activity.Status = "PENDING_APPROVAL";
        activity.SubmittedAt = now;
        activity.RejectionReason = null;
        activity.UpdatedAt = now;

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return true;
    }
}
