using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;

namespace VolunteerManagerment.Application.Features.Volunteers.Commands.DeleteVolunteer;

public class DeleteVolunteerCommandHandler(
    IApplicationDbContext context,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IOrganizationRepository organizationRepository,
    IVolunteerRepository volunteerRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<DeleteVolunteerCommand, DeleteVolunteerResult>
{
    public async Task<DeleteVolunteerResult> Handle(DeleteVolunteerCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var volunteer = await volunteerRepository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException("Không tìm thấy hồ sơ tình nguyện viên.");

        var roles = user.UserRoles.Select(r => r.Role.Code).ToList();
        if (roles.Contains("ORGANIZATION_ADMIN"))
        {
            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(volunteer.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền xóa hồ sơ tình nguyện viên này.");
        }
        else if (!roles.Contains("SUPER_ADMIN"))
        {
            throw new UnauthorizedAccessException("Bạn không có quyền xóa hồ sơ tình nguyện viên.");
        }

        var hasRegistrations = await context.ActivityRegistrations
            .AnyAsync(r => r.VolunteerId == volunteer.Id, cancellationToken);
        var hasCreditRecords = await context.VolunteerCreditRecords
            .AnyAsync(c => c.VolunteerId == volunteer.Id, cancellationToken);

        // Nếu đã có lịch sử đăng ký hoạt động hoặc sổ ngày công -> chuyển sang vô hiệu hóa để bảo toàn dữ liệu kiểm toán
        if (hasRegistrations || hasCreditRecords || volunteer.UserId.HasValue)
        {
            volunteer.IsActive = false;
            volunteer.UpdatedAt = DateTimeOffset.UtcNow;
            volunteerRepository.Update(volunteer);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return new DeleteVolunteerResult(
                Deleted: false,
                SoftDeactivated: true,
                Message: "Hồ sơ đã có tài khoản liên kết hoặc lịch sử tham gia nên đã được chuyển sang trạng thái Ngưng hoạt động để bảo toàn dữ liệu."
            );
        }

        volunteerRepository.Delete(volunteer);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new DeleteVolunteerResult(
            Deleted: true,
            SoftDeactivated: false,
            Message: "Đã xóa hồ sơ tình nguyện viên thành công."
        );
    }
}
