using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Auth.Commands.VerifyEmail;

public class VerifyEmailCommandHandler(
    IApplicationDbContext context,
    IVolunteerRepository volunteerRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<VerifyEmailCommand, VerifyEmailResultDto>
{
    public async Task<VerifyEmailResultDto> Handle(VerifyEmailCommand request, CancellationToken cancellationToken)
    {
        var tokenValue = request.Token?.Trim();
        if (string.IsNullOrWhiteSpace(tokenValue))
            throw new InvalidOperationException("Đường link xác thực không hợp lệ.");

        var verificationToken = await context.EmailVerificationTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.Token == tokenValue, cancellationToken)
            ?? throw new InvalidOperationException("Đường link xác thực không tồn tại hoặc không hợp lệ.");

        // Nếu tài khoản đã xác thực trước đó (ví dụ người dùng bấm lại link lần 2) -> trả thành công luôn
        if (verificationToken.IsUsed && verificationToken.User.IsEmailVerified)
        {
            return new VerifyEmailResultDto(
                Success: true,
                LinkedToExistingProfile: false,
                Message: "Email của bạn đã được xác thực trước đó. Bạn có thể đăng nhập ngay!"
            );
        }

        var now = DateTimeOffset.UtcNow;
        verificationToken.MarkAsUsed(now);

        var user = verificationToken.User;
        user.IsEmailVerified = true;
        user.UpdatedAt = now;

        // Sau khi xác thực email thành công, mới thực hiện liên kết (hoặc tạo mới) hồ sơ tình nguyện viên
        var linkedToExisting = false;
        var existingLinkedVolunteer = await volunteerRepository.GetByUserIdAsync(user.Id, cancellationToken);

        if (existingLinkedVolunteer is null)
        {
            var normalizedEmail = user.Email.Trim().ToLowerInvariant();
            var importedVolunteer = await volunteerRepository.GetByEmailAsync(normalizedEmail, cancellationToken);

            if (importedVolunteer is not null && !importedVolunteer.UserId.HasValue)
            {
                // Liên kết trực tiếp vào hồ sơ đã được import từ Excel (giữ nguyên toàn bộ MSSV, Lớp, SĐT, Ngày sinh...)
                importedVolunteer.UserId = user.Id;
                importedVolunteer.UpdatedAt = now;

                if (importedVolunteer.OrganizationId != Guid.Empty)
                {
                    user.OrganizationId = importedVolunteer.OrganizationId;
                }

                linkedToExisting = true;
            }
            else
            {
                var newVolunteer = new Volunteer
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    Email = normalizedEmail,
                    FullName = user.Username,
                    OrganizationId = user.OrganizationId,
                    VolunteerCode = $"TNV-{now:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}",
                    JoinedAt = DateOnly.FromDateTime(now.UtcDateTime),
                    CreatedAt = now,
                    UpdatedAt = now,
                    IsActive = true,
                    ConsentFaceAuth = false,
                };

                await volunteerRepository.AddAsync(newVolunteer, cancellationToken);
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var message = linkedToExisting
            ? "Xác thực email thành công! Tài khoản của bạn đã được tự động liên kết với hồ sơ tình nguyện viên có sẵn."
            : "Xác thực email thành công! Bạn đã có thể đăng nhập vào hệ thống.";

        return new VerifyEmailResultDto(
            Success: true,
            LinkedToExistingProfile: linkedToExisting,
            Message: message
        );
    }
}
