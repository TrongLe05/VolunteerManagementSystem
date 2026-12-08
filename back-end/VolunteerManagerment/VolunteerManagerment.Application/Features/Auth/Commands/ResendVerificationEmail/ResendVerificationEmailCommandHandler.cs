using System.Security.Cryptography;
using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Auth.Commands.ResendVerificationEmail;

public class ResendVerificationEmailCommandHandler(
    IUserRepository userRepository,
    IApplicationDbContext context,
    IEmailService emailService,
    IUnitOfWork unitOfWork
) : IRequestHandler<ResendVerificationEmailCommand, bool>
{
    public async Task<bool> Handle(ResendVerificationEmailCommand request, CancellationToken cancellationToken)
    {
        var email = request.Email?.Trim();
        if (string.IsNullOrWhiteSpace(email))
            throw new InvalidOperationException("Vui lòng nhập địa chỉ email.");

        var user = await userRepository.GetByUserNameOrEmailAsync(email, cancellationToken)
            ?? throw new KeyNotFoundException("Email này chưa được đăng ký trong hệ thống.");

        if (user.IsEmailVerified)
            throw new InvalidOperationException("Tài khoản này đã được xác thực email trước đó. Bạn có thể đăng nhập ngay.");

        var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');

        var verificationToken = new EmailVerificationToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = rawToken,
            ExpiresAt = DateTimeOffset.UtcNow.AddHours(24),
            IsUsed = false,
            CreatedAt = DateTimeOffset.UtcNow
        };

        await context.EmailVerificationTokens.AddAsync(verificationToken, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await emailService.SendEmailVerificationLinkAsync(user.Email, rawToken, cancellationToken);
        return true;
    }
}
