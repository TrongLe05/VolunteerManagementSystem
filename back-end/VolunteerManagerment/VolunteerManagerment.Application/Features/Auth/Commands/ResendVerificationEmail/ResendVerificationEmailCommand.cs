using MediatR;

namespace VolunteerManagerment.Application.Features.Auth.Commands.ResendVerificationEmail;

public record ResendVerificationEmailCommand(string Email) : IRequest<bool>;
