using VolunteerManagerment.Domain.Common;

namespace VolunteerManagerment.Domain.Entities;

public class StaffProfile : BaseEntity, IAuditableEntity
{
    public Guid UserId { get; set; }
    public Guid OrganizationId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? StaffCode { get; set; }
    public string? Position { get; set; }
    public string? Phone { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
    public Organization Organization { get; set; } = null!;
}
