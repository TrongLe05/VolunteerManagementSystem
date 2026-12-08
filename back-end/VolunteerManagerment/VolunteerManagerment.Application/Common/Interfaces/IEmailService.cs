namespace VolunteerManagerment.Application.Common.Interfaces;

public interface IEmailService
{
    Task SendPasswordResetEmailAsync(string email, string resetToken, CancellationToken cancellationToken = default);
    Task SendEmailVerificationLinkAsync(string email, string verificationToken, CancellationToken cancellationToken = default);
}
