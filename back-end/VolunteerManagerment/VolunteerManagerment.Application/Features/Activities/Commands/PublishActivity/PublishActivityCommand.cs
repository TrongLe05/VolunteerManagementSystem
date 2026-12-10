using MediatR;

namespace VolunteerManagerment.Application.Features.Activities.Commands.PublishActivity;

public record PublishActivityCommand(Guid ActivityId) : IRequest<string>;
