namespace VolunteerManagerment.Application.Common.Interfaces;

public record PlaceSearchResultDto(
    string PlaceId,
    string Name,
    string Address,
    decimal Latitude,
    decimal Longitude
);
public interface ILocationFindingService
{
    Task<List<PlaceSearchResultDto>> SearchPlacesAsync(string query, CancellationToken cancellationToken = default);
}
