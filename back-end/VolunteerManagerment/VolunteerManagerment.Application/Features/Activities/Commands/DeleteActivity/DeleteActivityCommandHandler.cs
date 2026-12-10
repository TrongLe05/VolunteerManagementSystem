using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Activities.Commands.DeleteActivity;

public class DeleteActivityCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IOrganizationRepository organizationRepository,
    IActivityRepository activityRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<DeleteActivityCommand, bool>
{
    public async Task<bool> Handle(DeleteActivityCommand request, CancellationToken cancellationToken)
    {
        var activity = await activityRepository.GetByIdWithDetailsAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException("Hoạt động không tồn tại.");

        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();

        if (roles.Contains("SUPER_ADMIN"))
        {
            // Super admin can delete any activity
        }
        else if (roles.Contains("ORGANIZATION_ADMIN"))
        {
            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(activity.OrganizationId))
            {
                throw new InvalidOperationException("Bạn không có quyền xóa hoạt động này.");
            }

            if (activity.Status == "PENDING_APPROVAL")
            {
                throw new InvalidOperationException("Hoạt động đang chờ phê duyệt, không thể xóa cho đến khi cấp trên xử lý.");
            }
        }
        else
        {
            throw new UnauthorizedAccessException("Bạn không có quyền xóa hoạt động này.");
        }

        activityRepository.Delete(activity);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return true;
    }
}
