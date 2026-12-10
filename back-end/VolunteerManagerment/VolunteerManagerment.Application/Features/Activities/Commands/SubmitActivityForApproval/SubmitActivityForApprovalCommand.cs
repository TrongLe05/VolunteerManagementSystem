using MediatR;

namespace VolunteerManagerment.Application.Features.Activities.Commands.SubmitActivityForApproval;

public record SubmitActivityForApprovalCommand(Guid ActivityId) : IRequest<bool>;
