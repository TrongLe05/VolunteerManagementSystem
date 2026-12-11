using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VolunteerManagerment.Application.Common.Authorization;
using VolunteerManagerment.Application.Common.Interfaces;

namespace VolunteerManagerment.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = AuthPolicies.RequireOrgAdmin)]
    public class PlacesController(ILocationFindingService locationFindingService) : ControllerBase
    {
        /// <summary>
        /// Tìm kiếm địa điểm tổ chức hoạt động
        /// </summary>
        [HttpGet("search")]
        public async Task<IActionResult> SearchPlaces(
            [FromQuery] string q,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(q))
            {
                return Ok(new List<PlaceSearchResultDto>());
            }

            var results = await locationFindingService.SearchPlacesAsync(q, cancellationToken);
            return Ok(results);
        }
    }
}
