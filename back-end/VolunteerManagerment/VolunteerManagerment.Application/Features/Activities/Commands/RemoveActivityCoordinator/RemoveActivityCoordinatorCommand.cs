using MediatR;

namespace VolunteerManagerment.Application.Features.Activities.Commands.RemoveActivityCoordinator;

public record RemoveActivityCoordinatorCommand(Guid ActivityId, Guid UserId) : IRequest<bool>;
