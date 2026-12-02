using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using VolunteerManagerment.Application.Common.Interfaces;

namespace VolunteerManagerment.Infrastructure.Services;

public class LocationFindingService(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<LocationFindingService> logger
) : ILocationFindingService
{
    private const string GoongAutoCompleteUrl = "https://rsapi.goong.io/v2/place/autocomplete";
    private const string GoongPlaceDetailUrl = "https://rsapi.goong.io/v2/place/detail";
    private const string GoongGeocodeUrl = "https://rsapi.goong.io/v2/geocode";
    // Tọa độ Trường ĐH Đồng Tháp để ưu tiên gợi ý các địa điểm lân cận trước
    private const string DefaultLocationBias = "10.4602,105.6425";

    public async Task<List<PlaceSearchResultDto>> SearchPlacesAsync(string query, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(query))
            return [];

        var apiKey = configuration["GoongMaps:ApiKey"] ?? configuration["GooglePlaces:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException("Chưa cấu hình GoongMaps:ApiKey trên hệ thống.");

        var trimmedQuery = query.Trim();

        // 1. Dùng Goong Place AutoComplete để tìm đúng địa điểm thực tế (POI: trường học, UBND, công viên...)
        var autoCompleteUrl =
            $"{GoongAutoCompleteUrl}?input={Uri.EscapeDataString(trimmedQuery)}" +
            $"&location={DefaultLocationBias}&limit=5&api_key={Uri.EscapeDataString(apiKey)}";

        var autoResponse = await httpClient.GetAsync(autoCompleteUrl, cancellationToken);
        if (!autoResponse.IsSuccessStatusCode)
        {
            var errorBody = await autoResponse.Content.ReadAsStringAsync(cancellationToken);
            logger.LogWarning("Goong AutoComplete API lỗi {StatusCode}: {Error}", autoResponse.StatusCode, errorBody);
            throw new InvalidOperationException("Không thể tìm kiếm địa điểm qua Goong Maps lúc này.");
        }

        var autoData = await autoResponse.Content.ReadFromJsonAsync<GoongAutoCompleteResponse>(cancellationToken: cancellationToken);
        var predictions = autoData?.Predictions?
            .Where(p => !string.IsNullOrWhiteSpace(p.PlaceId))
            .Take(5)
            .ToList();

        // 2. Lấy tọa độ chính xác từng tòa nhà song song qua Goong Place Detail
        if (predictions != null && predictions.Count > 0)
        {
            var detailTasks = predictions.Select(p => FetchPlaceDetailAsync(p, apiKey, cancellationToken));
            var detailedResults = await Task.WhenAll(detailTasks);

            var validPlaces = detailedResults
                .Where(r => r != null)
                .Select(r => r!)
                .ToList();

            if (validPlaces.Count > 0)
                return validPlaces;
        }

        // 3. Dự phòng sang Forward Geocode nếu người dùng nhập địa chỉ thuần không có POI
        return await FallbackGeocodeAsync(trimmedQuery, apiKey, cancellationToken);
    }

    private async Task<PlaceSearchResultDto?> FetchPlaceDetailAsync(
        GoongPrediction prediction,
        string apiKey,
        CancellationToken cancellationToken)
    {
        try
        {
            var detailUrl =
                $"{GoongPlaceDetailUrl}?place_id={Uri.EscapeDataString(prediction.PlaceId!)}" +
                $"&api_key={Uri.EscapeDataString(apiKey)}";

            var response = await httpClient.GetAsync(detailUrl, cancellationToken);
            if (!response.IsSuccessStatusCode) return null;

            var detailData = await response.Content.ReadFromJsonAsync<GoongPlaceDetailResponse>(cancellationToken: cancellationToken);
            var result = detailData?.Result;
            if (result?.Geometry?.Location == null) return null;

            var name = !string.IsNullOrWhiteSpace(result.Name)
                ? result.Name
                : (prediction.StructuredFormatting?.MainText
                    ?? prediction.Description?.Split(',')[0].Trim()
                    ?? "Địa điểm");

            var address = !string.IsNullOrWhiteSpace(result.FormattedAddress)
                ? result.FormattedAddress
                : (prediction.Description ?? string.Empty);

            return new PlaceSearchResultDto(
                PlaceId: prediction.PlaceId!,
                Name: name,
                Address: address,
                Latitude: Math.Round((decimal)result.Geometry.Location.Lat, 6),
                Longitude: Math.Round((decimal)result.Geometry.Location.Lng, 6)
            );
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Không thể lấy chi tiết Goong PlaceId {PlaceId}", prediction.PlaceId);
            return null;
        }
    }

    private async Task<List<PlaceSearchResultDto>> FallbackGeocodeAsync(
        string query,
        string apiKey,
        CancellationToken cancellationToken)
    {
        var geocodeUrl =
            $"{GoongGeocodeUrl}?address={Uri.EscapeDataString(query)}&api_key={Uri.EscapeDataString(apiKey)}";

        var response = await httpClient.GetAsync(geocodeUrl, cancellationToken);
        if (!response.IsSuccessStatusCode) return [];

        var data = await response.Content.ReadFromJsonAsync<GoongGeocodeResponse>(cancellationToken: cancellationToken);
        if (data?.Results == null || data.Results.Count == 0) return [];

        return data.Results
            .Where(r => r.Geometry?.Location != null)
            .Take(5)
            .Select(r => new PlaceSearchResultDto(
                PlaceId: !string.IsNullOrWhiteSpace(r.PlaceId) ? r.PlaceId : Guid.NewGuid().ToString(),
                Name: !string.IsNullOrWhiteSpace(r.Name)
                    ? r.Name
                    : (r.FormattedAddress?.Split(',')[0].Trim() ?? query),
                Address: r.FormattedAddress ?? string.Empty,
                Latitude: Math.Round((decimal)r.Geometry!.Location!.Lat, 6),
                Longitude: Math.Round((decimal)r.Geometry!.Location!.Lng, 6)
            ))
            .ToList();
    }

    // Các class nội bộ hứng JSON của Goong AutoComplete, Place Detail và Geocode
    private sealed class GoongAutoCompleteResponse
    {
        [JsonPropertyName("predictions")]
        public List<GoongPrediction>? Predictions { get; set; }
    }

    private sealed class GoongPrediction
    {
        [JsonPropertyName("place_id")]
        public string? PlaceId { get; set; }

        [JsonPropertyName("description")]
        public string? Description { get; set; }

        [JsonPropertyName("structured_formatting")]
        public GoongStructuredFormatting? StructuredFormatting { get; set; }
    }

    private sealed class GoongStructuredFormatting
    {
        [JsonPropertyName("main_text")]
        public string? MainText { get; set; }
    }

    private sealed class GoongPlaceDetailResponse
    {
        [JsonPropertyName("result")]
        public GoongPlaceDetailResult? Result { get; set; }
    }

    private sealed class GoongPlaceDetailResult
    {
        [JsonPropertyName("name")]
        public string? Name { get; set; }

        [JsonPropertyName("formatted_address")]
        public string? FormattedAddress { get; set; }

        [JsonPropertyName("geometry")]
        public GoongGeometry? Geometry { get; set; }
    }

    private sealed class GoongGeocodeResponse
    {
        [JsonPropertyName("results")]
        public List<GoongGeocodeItem>? Results { get; set; }
    }

    private sealed class GoongGeocodeItem
    {
        [JsonPropertyName("place_id")]
        public string? PlaceId { get; set; }

        [JsonPropertyName("name")]
        public string? Name { get; set; }

        [JsonPropertyName("formatted_address")]
        public string? FormattedAddress { get; set; }

        [JsonPropertyName("geometry")]
        public GoongGeometry? Geometry { get; set; }
    }

    private sealed class GoongGeometry
    {
        [JsonPropertyName("location")]
        public GoongLocation? Location { get; set; }
    }

    private sealed class GoongLocation
    {
        [JsonPropertyName("lat")]
        public double Lat { get; set; }

        [JsonPropertyName("lng")]
        public double Lng { get; set; }
    }
}
