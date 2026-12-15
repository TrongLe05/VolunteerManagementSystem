using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VolunteerManagerment.Application.Common.Authorization;
using VolunteerManagerment.Application.Features.Volunteers.Commands.CreateVolunteer;
using VolunteerManagerment.Application.Features.Volunteers.Commands.DeleteVolunteer;
using VolunteerManagerment.Application.Features.Volunteers.Commands.GrantManualCredit;
using VolunteerManagerment.Application.Features.Volunteers.Commands.ImportVolunteersFromExcel;
using VolunteerManagerment.Application.Features.Volunteers.Commands.UpdateMyProfile;
using VolunteerManagerment.Application.Features.Volunteers.Commands.UpdateVolunteer;
using VolunteerManagerment.Application.Features.Volunteers.Queries.GetMyCreditHistory;
using VolunteerManagerment.Application.Features.Volunteers.Queries.GetMyProfile;
using VolunteerManagerment.Application.Features.Volunteers.Queries.GetVolunteerByIdQuery;
using VolunteerManagerment.Application.Features.Volunteers.Queries.GetVolunteerCreditHistory;
using VolunteerManagerment.Application.Features.Volunteers.Queries.GetVolunteerImportTemplate;
using VolunteerManagerment.Application.Features.Volunteers.Queries.GetVolunteers;

namespace VolunteerManagerment.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class VolunteersController(ISender sender) : ControllerBase
    {
        [HttpGet("me")]
        public async Task<IActionResult> GetMyProfile(CancellationToken cancellationToken)
        {
            var result = await sender.Send(new GetMyProfileQuery(), cancellationToken);
            return Ok(result);
        }

        [HttpGet("me/credits")]
        public async Task<IActionResult> GetMyCredits(CancellationToken cancellationToken)
        {
            var result = await sender.Send(new GetMyCreditHistoryQuery(), cancellationToken);
            return Ok(result);
        }

        [HttpPut("me")]
        public async Task<IActionResult> UpdateMyProfile([FromBody] UpdateMyProfileCommand command, CancellationToken cancellationToken)
        {
            var result = await sender.Send(command, cancellationToken);
            return Ok(result);
        }

        [HttpGet]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> GetVolunteers([FromQuery] GetVolunteersQuery query, CancellationToken cancellationToken)
        {
            var result = await sender.Send(query, cancellationToken);
            return Ok(result);
        }

        [HttpGet("{id}")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> GetVolunteerById([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new GetVolunteerByIdQuery(id), cancellationToken);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> CreateVolunteer([FromBody] CreateVolunteerCommand command, CancellationToken cancellationToken)
        {
            var result = await sender.Send(command, cancellationToken);
            return CreatedAtAction(nameof(GetVolunteerById), new { id = result.Id }, result);
        }

        [HttpPut("{id}")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> UpdateVolunteer([FromRoute] Guid id, [FromBody] UpdateVolunteerCommand command, CancellationToken cancellationToken)
        {
            if (id != command.Id)
            {
                command = command with { Id = id };
            }
            var result = await sender.Send(command, cancellationToken);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> DeleteVolunteer([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new DeleteVolunteerCommand(id), cancellationToken);
            return Ok(result);
        }

        [HttpGet("{id}/credits")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> GetVolunteerCredits([FromRoute] Guid id, CancellationToken cancellationToken)
        {
            var result = await sender.Send(new GetVolunteerCreditHistoryQuery(id), cancellationToken);
            return Ok(result);
        }

        [HttpPost("{id}/credits/manual-grant")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> GrantManualCredit([FromRoute] Guid id, [FromBody] GrantManualCreditCommand command, CancellationToken cancellationToken)
        {
            if (id != command.VolunteerId)
            {
                command = command with { VolunteerId = id };
            }
            var result = await sender.Send(command, cancellationToken);
            return Ok(result);
        }

        [HttpGet("import-template")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        public async Task<IActionResult> DownloadImportTemplate(CancellationToken cancellationToken)
        {
            var content = await sender.Send(new GetVolunteerImportTemplateQuery(), cancellationToken);
            return File(
                content,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "Mau_Danh_Sach_Tinh_Nguyen_Vien.xlsx");
        }

        [HttpPost("import")]
        [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> ImportVolunteersFromExcel(IFormFile file, [FromForm] Guid organizationId, CancellationToken cancellationToken)
        {
            
            using var stream = file.OpenReadStream();
            var result = await sender.Send(new ImportVolunteersFromExcelCommand(stream, file?.FileName ?? string.Empty, organizationId), cancellationToken);
            return Ok(result);
        }
    }
}
