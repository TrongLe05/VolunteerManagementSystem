using MediatR;
using VolunteerManagerment.Application.Features.Volunteers.DTOs;

namespace VolunteerManagerment.Application.Features.Volunteers.Commands.CreateVolunteer;

public record CreateVolunteerCommand(
    Guid OrganizationId,
    string FullName,
    string Email,
    string? StudentCode,
    string? ClassName,
    string? Gender,
    DateOnly? DateOfBirth,
    string? Phone
) : IRequest<VolunteerDto>;
