using MediatR;
using VolunteerManagerment.Application.Features.Activities.DTOs;

namespace VolunteerManagerment.Application.Features.Activities.Commands.AssignActivityCoordinator;

public record AssignActivityCoordinatorCommand(
    Guid ActivityId,
    Guid? UserId = null,
    string? Email = null
) : IRequest<ActivityCoordinatorDto>;
