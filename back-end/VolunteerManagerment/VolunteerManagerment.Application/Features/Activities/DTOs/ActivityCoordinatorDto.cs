namespace VolunteerManagerment.Application.Features.Activities.DTOs;

public record ActivityCoordinatorDto(
    Guid UserId,
    string Username,
    string Email,
    string? FullName,
    Guid AssignedBy,
    string AssignedByName,
    DateTimeOffset AssignedAt
);
