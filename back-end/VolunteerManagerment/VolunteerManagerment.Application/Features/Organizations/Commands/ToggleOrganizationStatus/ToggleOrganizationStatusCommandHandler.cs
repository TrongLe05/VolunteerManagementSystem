using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Organizations.Commands.ToggleOrganizationStatus;

public class ToggleOrganizationStatusCommandHandler(
    IOrganizationRepository organizationRepository,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<ToggleOrganizationStatusCommand, bool>
{
    public async Task<bool> Handle(ToggleOrganizationStatusCommand request, CancellationToken cancellationToken)
    {
        var org = await organizationRepository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException("Tổ chức không tồn tại.");

        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được danh tính người dùng.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();
        if (!roles.Contains("SUPER_ADMIN"))
        {
            if (!roles.Contains("ORGANIZATION_ADMIN"))
                throw new UnauthorizedAccessException("Bạn không có quyền thay đổi trạng thái tổ chức.");

            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(request.Id))
                throw new UnauthorizedAccessException("Bạn không có quyền thay đổi trạng thái tổ chức ngoài phạm vi quản lý của mình.");
        }

        if (!request.IsActive)
        {
            if (!org.ParentId.HasValue)
                throw new InvalidOperationException("Không thể ngừng hoạt động tổ chức cao nhất của hệ thống.");

            var activeChildren = await organizationRepository.FindAsync(
                o => o.ParentId == request.Id && o.IsActive,
                cancellationToken);
            if (activeChildren.Any())
                throw new InvalidOperationException("Không thể ngừng hoạt động tổ chức vì còn tổ chức con đang hoạt động.");
        }
        else if (org.ParentId.HasValue)
        {
            var parent = await organizationRepository.GetByIdAsync(org.ParentId.Value, cancellationToken);
            if (parent is not null && !parent.IsActive)
                throw new InvalidOperationException("Không thể kích hoạt lại đơn vị khi đơn vị cấp trên đang ngừng hoạt động.");
        }

        org.IsActive = request.IsActive;
        org.UpdatedAt = DateTimeOffset.UtcNow;

        organizationRepository.Update(org);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return true;
    }
}
