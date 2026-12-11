using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VolunteerManagerment.Application.Common.Authorization;
using VolunteerManagerment.Application.Features.Activities.Commands.AssignActivityCoordinator;
using VolunteerManagerment.Application.Features.Activities.Commands.CancelActivityRegistration;
using VolunteerManagerment.Application.Features.Activities.Commands.CreateActivity;
using VolunteerManagerment.Application.Features.Activities.Commands.DeleteActivity;
using VolunteerManagerment.Application.Features.Activities.Commands.PublishActivity;
using VolunteerManagerment.Application.Features.Activities.Commands.RegisterActivity;
using VolunteerManagerment.Application.Features.Activities.Commands.RemoveActivityCoordinator;
using VolunteerManagerment.Application.Features.Activities.Commands.ReviewActivity;
using VolunteerManagerment.Application.Features.Activities.Commands.ReviewActivityRegistration;
using VolunteerManagerment.Application.Features.Activities.Commands.SubmitActivityForApproval;
using VolunteerManagerment.Application.Features.Activities.Commands.UpdateActivity;
using VolunteerManagerment.Application.Features.Activities.Queries.GetActivities;
using VolunteerManagerment.Application.Features.Activities.Queries.GetActivityById;
using VolunteerManagerment.Application.Features.Activities.Queries.GetActivityCoordinators;
using VolunteerManagerment.Application.Features.Activities.Queries.GetActivityRegistrations;
using VolunteerManagerment.Application.Features.Activities.Queries.GetAdminActivities;
using VolunteerManagerment.Application.Features.Activities.Queries.GetMyActivityRegistrations;

namespace VolunteerManagerment.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ActivitiesController(ISender sender) : ControllerBase
    {
        [HttpPost]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> CreateActivity([FromBody] CreateActivityCommand command, CancellationToken cancellationToken)
        {
            var activityId = await sender.Send(command, cancellationToken);
            return CreatedAtAction(nameof(GetActivityById), new { id = activityId }, activityId);
        }

        [HttpGet("manage")]
        [Authorize(Policy = AuthPolicies.RequireStaffOrAdmin)]
        public async Task<IActionResult> GetAdminActivities([FromQuery] GetAdminActivitiesQuery query, CancellationToken cancellationToken)
        {
            var activities = await sender.Send(query, cancellationToken);
            return Ok(activities);
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetActivityById([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var activity = await sender.Send(new GetActivityByIdQuery(id), cancellationToken);
            return Ok(activity);
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetActivities([FromQuery] GetActivitiesQuery query, CancellationToken cancellationToken)
        {
            var activities = await sender.Send(query, cancellationToken);
            return Ok(activities);
        }

        [HttpPut("{id}")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> UpdateActivity([FromRoute] Guid id, [FromBody] UpdateActivityCommand command, CancellationToken cancellationToken)
        {
            if (id != command.Id)
                return BadRequest("Id ở đường dẫn không khớp với Id ở body.");
            var result = await sender.Send(command, cancellationToken);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> DeleteActivity([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new DeleteActivityCommand(id), cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Cán bộ trình duyệt hoạt động (DRAFT / REJECTED -> PENDING_APPROVAL)
        /// </summary>
        [HttpPost("{id}/submit")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> SubmitForApproval([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new SubmitActivityForApprovalCommand(id), cancellationToken);
            return Ok(new { success = result, status = "PENDING_APPROVAL" });
        }

        /// <summary>
        /// Cấp trên (SUPER_ADMIN hoặc đơn vị cha) phê duyệt hoặc từ chối hoạt động
        /// </summary>
        [HttpPost("{id}/review")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> ReviewActivity([FromRoute] Guid id, [FromBody] ReviewActivityCommand command, CancellationToken cancellationToken)
        {
            var status = await sender.Send(command with { ActivityId = id }, cancellationToken);
            return Ok(new { success = true, status });
        }

        /// <summary>
        /// Đơn vị chủ quản công bố hoạt động đã được phê duyệt (APPROVED -> OPEN/ONGOING)
        /// </summary>
        [HttpPost("{id}/publish")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> PublishActivity([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var status = await sender.Send(new PublishActivityCommand(id), cancellationToken);
            return Ok(new { success = true, status });
        }

        /// <summary>
        /// Xem danh sách cán bộ / tình nguyện viên được ủy quyền điểm danh cho hoạt động
        /// </summary>
        [HttpGet("{id}/coordinators")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> GetCoordinators([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new GetActivityCoordinatorsQuery(id), cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Ủy quyền điểm danh cho 1 tài khoản (theo UserId hoặc Email)
        /// </summary>
        [HttpPost("{id}/coordinators")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> AssignCoordinator([FromRoute] Guid id, [FromBody] AssignActivityCoordinatorCommand command, CancellationToken cancellationToken)
        {
            var result = await sender.Send(command with { ActivityId = id }, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Thu hồi quyền phụ trách điểm danh của 1 tài khoản
        /// </summary>
        [HttpDelete("{id}/coordinators/{userId}")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> RemoveCoordinator([FromRoute] Guid id, [FromRoute] Guid userId, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new RemoveActivityCoordinatorCommand(id, userId), cancellationToken);
            return Ok(new { success = result });
        }

        [HttpPost("{id}/register")]
        [Authorize(Policy = AuthPolicies.RequireVolunteer)]
        public async Task<IActionResult> RegisterActivity([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new RegisterActivityCommand(id), cancellationToken);
            return Ok(result);
        }

        [HttpPut("{id}/cancel-registration")]
        [Authorize(Policy = AuthPolicies.RequireVolunteer)]
        public async Task<IActionResult> CancelActivityRegistration([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new CancelActivityRegistrationCommand(id), cancellationToken);
            return Ok(result);
        }

        [HttpPut("{id}/registrations/{registrationId}/status")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> ReviewActivityRegistration([FromRoute] Guid id, [FromRoute] Guid registrationId, [FromBody] ReviewActivityRegistrationCommand command, CancellationToken cancellationToken)
        {
            if (id != command.ActivityId || registrationId != command.RegistrationId)
                return BadRequest("Id ở đường dẫn không khớp với Id ở body.");
            var result = await sender.Send(command, cancellationToken);
            return Ok(result);
        }

        [HttpGet("{id}/registrations")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> GetActivityRegistrations(
            [FromRoute] Guid id,
            [FromQuery] string? searchTerm,
            [FromQuery] string? status,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var query = new GetActivityRegistrationsQuery(id, searchTerm, status, pageNumber, pageSize);
            var result = await sender.Send(query, cancellationToken);
            return Ok(result);
        }

        [HttpGet("my-registrations")]
        [Authorize(Policy = AuthPolicies.RequireVolunteer)]
        public async Task<IActionResult> GetMyActivityRegistrations(
            [FromQuery] GetMyActivityRegistrationsQuery query,
            CancellationToken cancellationToken = default)
        {
            var result = await sender.Send(query, cancellationToken);
            return Ok(result);
        }
    }
}
