using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Activities.Commands.UpdateActivity;

public class UpdateActivityCommandHandler(
    IApplicationDbContext context,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IActivityRepository activityRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<UpdateActivityCommand, bool>
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    public async Task<bool> Handle(UpdateActivityCommand request, CancellationToken cancellationToken)
    {
        var activity = await activityRepository.GetByIdWithDetailsAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException("Hoạt động không tồn tại.");

        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không thể xác định người dùng hiện tại.");
        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng hiện tại không tồn tại.");

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();
        if (roles.Contains("SUPER_ADMIN"))
        {
            // Super admin can update any activity
        }
        else if (roles.Contains("ORGANIZATION_ADMIN"))
        {
            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(activity.OrganizationId))
                throw new InvalidOperationException("Bạn không có quyền chỉnh sửa hoạt động của đơn vị này.");
        }
        else
        {
            throw new UnauthorizedAccessException("Người dùng hiện tại không có quyền chỉnh sửa hoạt động này.");
        }

        var now = DateTimeOffset.UtcNow;
        var todayVn = DateOnly.FromDateTime(now.ToOffset(VietnamOffset).DateTime);
        var actStartDate = DateOnly.FromDateTime(request.StartTime.ToOffset(VietnamOffset).DateTime);
        var actEndDate = DateOnly.FromDateTime(request.EndTime.ToOffset(VietnamOffset).DateTime);

        if (request.EndTime <= request.StartTime)
            throw new InvalidOperationException("Thời gian kết thúc phải lớn hơn thời gian bắt đầu.");

        var newStartTimeUtc = request.StartTime.ToUniversalTime();
        var isStartTimeChanged = Math.Abs((newStartTimeUtc - activity.StartTime).TotalSeconds) >= 1;
        var isNotStartedYet = activity.Status is "DRAFT" or "PENDING_APPROVAL" or "REJECTED" or "APPROVED" or "OPEN";

        if ((isStartTimeChanged || isNotStartedYet) && actStartDate < todayVn)
            throw new InvalidOperationException("Ngày bắt đầu hoạt động phải lớn hơn hoặc bằng ngày hiện tại.");

        var effectiveRequiresRegistration = request.RequiresRegistration ?? activity.RequiresRegistration;
        DateTimeOffset? updatedDeadlineUtc = null;
        if (effectiveRequiresRegistration)
        {
            var effectiveDeadline = request.RegistrationDeadline ?? activity.RegistrationDeadline;
            if (!effectiveDeadline.HasValue)
                throw new InvalidOperationException("Vui lòng chọn hạn chót đăng ký cho hoạt động có yêu cầu đăng ký.");

            var candidateDeadlineUtc = effectiveDeadline.Value.ToUniversalTime();
            if (candidateDeadlineUtc > newStartTimeUtc)
                throw new InvalidOperationException("Hạn chót đăng ký phải nhỏ hơn hoặc bằng thời gian bắt đầu hoạt động.");

            var isDeadlineChanged = !activity.RegistrationDeadline.HasValue
                || Math.Abs((candidateDeadlineUtc - activity.RegistrationDeadline.Value).TotalSeconds) >= 1;
            var isSwitchingToRequired = !activity.RequiresRegistration && effectiveRequiresRegistration;

            if ((isDeadlineChanged || isSwitchingToRequired) && candidateDeadlineUtc <= now)
                throw new InvalidOperationException("Hạn chót đăng ký phải lớn hơn thời điểm hiện tại.");

            updatedDeadlineUtc = candidateDeadlineUtc;
        }

        if (activity.Campaign is not null)
        {
            if (actStartDate < activity.Campaign.StartDate || actEndDate > activity.Campaign.EndDate)
                throw new InvalidOperationException($"Thời gian hoạt động phải nằm trong khoảng thời gian của chiến dịch ({activity.Campaign.StartDate:dd/MM/yyyy} - {activity.Campaign.EndDate:dd/MM/yyyy}).");
        }

        activity.Name = request.Name.Trim();
        activity.Description = request.Description?.Trim();
        activity.StartTime = newStartTimeUtc;
        activity.EndTime = request.EndTime.ToUniversalTime();
        activity.RegistrationDeadline = updatedDeadlineUtc;
        activity.Capacity = request.Capacity;
        activity.CreditDays = request.CreditDays;
        activity.RequiresRegistration = effectiveRequiresRegistration;

        var isSuperAdmin = roles.Contains("SUPER_ADMIN");
        if (!isSuperAdmin && activity.Status == "PENDING_APPROVAL")
        {
            throw new InvalidOperationException("Hoạt động đang chờ phê duyệt, không thể chỉnh sửa cho đến khi cấp trên xử lý.");
        }

        // Cán bộ đơn vị (ORGANIZATION_ADMIN) không được tự xuất bản hoạt động đang ở DRAFT / REJECTED / APPROVED
        if (!isSuperAdmin && activity.Status is "DRAFT" or "REJECTED" or "APPROVED")
        {
            if (request.Status == "CANCELLED")
            {
                activity.Status = "CANCELLED";
            }
            // Giữ nguyên trạng thái quy trình phê duyệt
        }
        else if (request.Status is not ("DRAFT" or "PENDING_APPROVAL" or "REJECTED" or "APPROVED" or "CANCELLED"))
        {
            if (activity.EndTime <= now)
            {
                activity.Status = "COMPLETED";
            }
            else if (activity.StartTime <= now)
            {
                activity.Status = "ONGOING";
            }
            else
            {
                activity.Status = "OPEN";
            }
        }
        else
        {
            activity.Status = request.Status;
        }

        activity.UpdatedAt = now;

        if (request.Locations is not null)
        {
            if (activity.Locations.Count > 0)
            {
                context.ActivityLocations.RemoveRange(activity.Locations);
            }

            var newLocations = request.Locations.Select(l => new ActivityLocation
            {
                Id = Guid.NewGuid(),
                ActivityId = activity.Id,
                Name = l.Name.Trim(),
                Address = l.Address?.Trim(),
                Latitude = l.Latitude,
                Longitude = l.Longitude,
                AllowedRadiusMeters = l.AllowedRadiusMeters,
                CreatedAt = DateTimeOffset.UtcNow
            }).ToList();

            await context.ActivityLocations.AddRangeAsync(newLocations, cancellationToken);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return true;
    }
}
