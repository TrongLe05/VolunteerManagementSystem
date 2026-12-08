using MediatR;
using VolunteerManagerment.Application.Features.Volunteers.DTOs;

namespace VolunteerManagerment.Application.Features.Volunteers.Commands.UpdateVolunteer;

public record UpdateVolunteerCommand(
    Guid Id,
    Guid OrganizationId,
    string FullName,
    string? Email,
    string? StudentCode,
    string? ClassName,
    string? Gender,
    DateOnly? DateOfBirth,
    string? Phone,
    bool IsActive = true
) : IRequest<VolunteerDto>;
