using VolunteerManagerment.Domain.Common;
using VolunteerManagerment.Domain.Exceptions;

namespace VolunteerManagerment.Domain.Entities;

public class EmailVerificationToken : BaseEntity
{
    public Guid UserId { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
    public bool IsUsed { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    // Navigation property
    public User User { get; set; } = null!;

    public void MarkAsUsed(DateTimeOffset currentTime)
    {
        if (IsUsed)
            throw new DomainException("Đường link xác thực email này đã được sử dụng.");

        if (currentTime > ExpiresAt)
            throw new DomainException("Đường link xác thực email đã hết hạn. Vui lòng yêu cầu gửi lại email xác thực.");

        IsUsed = true;
    }
}
