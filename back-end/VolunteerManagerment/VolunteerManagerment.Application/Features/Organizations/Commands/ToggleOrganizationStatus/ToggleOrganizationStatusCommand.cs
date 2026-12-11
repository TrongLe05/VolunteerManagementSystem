using MediatR;

namespace VolunteerManagerment.Application.Features.Organizations.Commands.ToggleOrganizationStatus;

public record ToggleOrganizationStatusCommand(Guid Id, bool IsActive) : IRequest<bool>;
