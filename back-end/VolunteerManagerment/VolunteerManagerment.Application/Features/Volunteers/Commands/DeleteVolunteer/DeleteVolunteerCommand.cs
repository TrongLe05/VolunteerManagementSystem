using MediatR;

namespace VolunteerManagerment.Application.Features.Volunteers.Commands.DeleteVolunteer;

public record DeleteVolunteerResult(bool Deleted, bool SoftDeactivated, string Message);

public record DeleteVolunteerCommand(Guid Id) : IRequest<DeleteVolunteerResult>;
