using MediatR;

namespace VolunteerManagerment.Application.Features.Activities.Commands.ReviewActivity;

public record ReviewActivityCommand(
    Guid ActivityId,
    bool Approve,
    string? RejectionReason = null
) : IRequest<string>;
