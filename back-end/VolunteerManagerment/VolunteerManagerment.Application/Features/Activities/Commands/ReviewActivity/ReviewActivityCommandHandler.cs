using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Activities.Commands.ReviewActivity;

public class ReviewActivityCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IActivityRepository activityRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<ReviewActivityCommand, string>
{
    public async Task<string> Handle(ReviewActivityCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng hiện tại.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var activity = await activityRepository.GetByIdAsync(request.ActivityId, cancellationToken)
            ?? throw new KeyNotFoundException("Hoạt động không tồn tại.");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();
        var isSuperAdmin = roles.Contains("SUPER_ADMIN");

        if (!isSuperAdmin)
        {
            if (!roles.Contains("ORGANIZATION_ADMIN"))
                throw new UnauthorizedAccessException("Bạn không có quyền phê duyệt hoạt động.");

            // Cấp trên phê duyệt phải thuộc tổ chức cha (không được tự duyệt hoạt động của chính đơn vị mình)
            var subOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!subOrgs.Contains(activity.OrganizationId) || user.OrganizationId == activity.OrganizationId)
                throw new UnauthorizedAccessException("Chỉ cấp trên trực tiếp (Đoàn Trường hoặc đơn vị cha) mới có quyền phê duyệt hoạt động này.");
        }

        if (activity.Status != "PENDING_APPROVAL")
            throw new InvalidOperationException("Chỉ có thể phê duyệt hoặc từ chối hoạt động đang ở trạng thái Chờ phê duyệt (PENDING_APPROVAL).");

        var now = DateTimeOffset.UtcNow;

        if (request.Approve)
        {
            activity.Status = "APPROVED";
            activity.ApprovedBy = userId;
            activity.ApprovedAt = now;
            activity.RejectionReason = null;
        }
        else
        {
            if (string.IsNullOrWhiteSpace(request.RejectionReason))
                throw new InvalidOperationException("Vui lòng nhập lý do từ chối hoặc yêu cầu chỉnh sửa.");

            activity.Status = "REJECTED";
            activity.RejectionReason = request.RejectionReason.Trim();
        }

        activity.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return activity.Status;
    }
}
