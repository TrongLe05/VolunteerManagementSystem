using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Activities.Commands.CreateActivity;

public class CreateActivityCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IOrganizationRepository organizationRepository,
    IActivityRepository activityRepository,
    ICampaignRepository campaignRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<CreateActivityCommand, Guid>
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    public async Task<Guid> Handle(CreateActivityCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng hiện tại.");
        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        Campaign? campaign = null;
        Guid targetOrgId;

        if (request.CampaignId.HasValue)
        {
            campaign = await campaignRepository.GetByIdAsync(request.CampaignId.Value, cancellationToken)
                ?? throw new KeyNotFoundException("Chiến dịch không tồn tại.");
            targetOrgId = campaign.OrganizationId;
        }
        else
        {
            targetOrgId = request.OrganizationId ?? user.OrganizationId;
            var org = await organizationRepository.GetByIdAsync(targetOrgId, cancellationToken)
                ?? throw new KeyNotFoundException("Đơn vị tổ chức không tồn tại.");
            targetOrgId = org.Id;
        }

        var roles = user.UserRoles.Select(ur => ur.Role.Code).ToList();
        if (roles.Contains("SUPER_ADMIN"))
        {
            // Super admin can create activities in any organization/campaign
        }
        else if (roles.Contains("ORGANIZATION_ADMIN"))
        {
            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(targetOrgId))
                throw new InvalidOperationException("Bạn không có quyền tạo hoạt động cho đơn vị này.");
        }
        else
        {
            throw new UnauthorizedAccessException("Bạn không có quyền tạo hoạt động.");
        }

        if (campaign is not null)
        {
            if (campaign.Status is "COMPLETED" or "CANCELLED")
                throw new InvalidOperationException("Không thể thêm hoạt động vào chiến dịch đã kết thúc hoặc đã bị hủy.");

            var actStartDate = DateOnly.FromDateTime(request.StartTime.ToOffset(VietnamOffset).DateTime);
            var actEndDate = DateOnly.FromDateTime(request.EndTime.ToOffset(VietnamOffset).DateTime);
            if (actStartDate < campaign.StartDate || actEndDate > campaign.EndDate)
                throw new InvalidOperationException($"Thời gian hoạt động phải nằm trong khoảng thời gian của chiến dịch ({campaign.StartDate:dd/MM/yyyy} - {campaign.EndDate:dd/MM/yyyy}).");
        }

        var isSuperAdmin = roles.Contains("SUPER_ADMIN");
        var now = DateTimeOffset.UtcNow;

        // SUPER_ADMIN tạo hoạt động được mở ngay (OPEN); ORGANIZATION_ADMIN tạo ở trạng thái DRAFT để trình cấp trên phê duyệt
        var newActivity = new Activity
        {
            Id = Guid.NewGuid(),
            CampaignId = request.CampaignId,
            OrganizationId = targetOrgId,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            StartTime = request.StartTime.ToUniversalTime(),
            EndTime = request.EndTime.ToUniversalTime(),
            Capacity = request.Capacity,
            CreditDays = request.CreditDays,
            RequiresRegistration = request.RequiresRegistration,
            Status = isSuperAdmin ? "OPEN" : "DRAFT",
            ApprovedBy = isSuperAdmin ? userId : null,
            ApprovedAt = isSuperAdmin ? now : null,
            CreatedBy = userId,
            CreatedAt = now,
            UpdatedAt = now,
            Locations = request.Locations?.Select(loc => new ActivityLocation
            {
                Id = Guid.NewGuid(),
                Name = loc.Name.Trim(),
                Address = loc.Address?.Trim(),
                Latitude = loc.Latitude,
                Longitude = loc.Longitude,
                AllowedRadiusMeters = loc.AllowedRadiusMeters,
                CreatedAt = now
            }).ToList() ?? []
        };

        await activityRepository.AddAsync(newActivity, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return newActivity.Id;
    }
}
