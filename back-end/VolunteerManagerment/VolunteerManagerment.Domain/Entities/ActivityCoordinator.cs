namespace VolunteerManagerment.Domain.Entities;

public class ActivityCoordinator
{
    public Guid ActivityId { get; set; }
    public Guid UserId { get; set; }
    public Guid AssignedBy { get; set; }
    public DateTimeOffset AssignedAt { get; set; } = DateTimeOffset.UtcNow;

    // Navigation properties
    public Activity Activity { get; set; } = null!;
    public User User { get; set; } = null!;
    public User Assigner { get; set; } = null!;
}
