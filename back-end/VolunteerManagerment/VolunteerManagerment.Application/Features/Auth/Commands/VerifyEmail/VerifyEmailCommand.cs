using MediatR;

namespace VolunteerManagerment.Application.Features.Auth.Commands.VerifyEmail;

public record VerifyEmailResultDto(
    bool Success,
    bool LinkedToExistingProfile,
    string Message
);

public record VerifyEmailCommand(string Token) : IRequest<VerifyEmailResultDto>;
