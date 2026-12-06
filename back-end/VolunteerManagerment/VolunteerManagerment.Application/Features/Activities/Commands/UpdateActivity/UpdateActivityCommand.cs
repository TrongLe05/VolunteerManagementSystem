using MediatR;

namespace VolunteerManagerment.Application.Features.Activities.Commands.UpdateActivity;

public record UpdateActivityCommand(
    Guid Id,
    string Name,
    string? Description,
    DateTimeOffset StartTime,
    DateTimeOffset EndTime,
    int? Capacity,
    decimal CreditDays,
    string? Status = null,
    List<UpdateActivityLocationRequest>? Locations = null,
    bool? RequiresRegistration = null
) : IRequest<bool>;

public record UpdateActivityLocationRequest(
    string Name,
    string? Address,
    decimal Latitude,
    decimal Longitude,
    decimal AllowedRadiusMeters = 100.0m
);