using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext, IApplicationDbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();
    public DbSet<EmailVerificationToken> EmailVerificationTokens => Set<EmailVerificationToken>();
    public DbSet<Volunteer> Volunteers => Set<Volunteer>();
    public DbSet<StaffProfile> StaffProfiles => Set<StaffProfile>();
    public DbSet<Campaign> Campaigns => Set<Campaign>();
    public DbSet<Activity> Activities => Set<Activity>();
    public DbSet<ActivityLocation> ActivityLocations => Set<ActivityLocation>();
    public DbSet<ActivityRegistration> ActivityRegistrations => Set<ActivityRegistration>();
    public DbSet<ActivityCoordinator> ActivityCoordinators => Set<ActivityCoordinator>();
    public DbSet<Attendance> Attendances => Set<Attendance>();
    public DbSet<AttendanceSession> AttendanceSessions => Set<AttendanceSession>();
    public DbSet<VolunteerCreditRecord> VolunteerCreditRecords => Set<VolunteerCreditRecord>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<UserRole>(entity =>
        {
            entity.ToTable("user_roles");
            entity.HasKey(ur => new { ur.UserId, ur.RoleId });

            entity.HasOne(ur => ur.User)
                .WithMany(u => u.UserRoles)
                .HasForeignKey(ur => ur.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(ur => ur.Role)
                .WithMany(r => r.UserRoles)
                .HasForeignKey(ur => ur.RoleId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.ToTable("refresh_tokens");

            entity.HasIndex(rt => rt.Token).IsUnique();

            entity.HasOne(rt => rt.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(rt => rt.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PasswordResetToken>(entity =>
        {
            entity.ToTable("password_reset_tokens");
            entity.HasOne(rt => rt.User)
                  .WithMany()
                  .HasForeignKey(rt => rt.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<EmailVerificationToken>(entity =>
        {
            entity.ToTable("email_verification_tokens");
            entity.HasIndex(t => t.Token).IsUnique().HasDatabaseName("idx_email_verification_tokens_token");
            entity.Property(t => t.Token).HasMaxLength(255).IsRequired();
            entity.HasOne(t => t.User)
                  .WithMany()
                  .HasForeignKey(t => t.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Volunteer>(entity =>
        {
            entity.ToTable("volunteers");
            entity.HasIndex(v => v.VolunteerCode).IsUnique();
            entity.Property(v => v.Email).HasMaxLength(255);
            entity.HasIndex(v => v.Email).IsUnique().HasDatabaseName("idx_volunteers_email");
            entity.HasOne(v => v.User)
                .WithOne()
                .HasForeignKey<Volunteer>(v => v.UserId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(v => v.Organization)
                .WithMany()
                .HasForeignKey(v => v.OrganizationId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Campaign>(entity =>
        {
            entity.ToTable("campaigns");
            entity.Property(c => c.Name).HasMaxLength(255).IsRequired();
            entity.Property(c => c.Status).HasMaxLength(30).IsRequired().HasDefaultValue("DRAFT");
            entity.Property(c => c.Description).IsRequired(false);
            entity.HasOne(c => c.Organization)
                .WithMany(o => o.Campaigns)
                .HasForeignKey(c => c.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(c => c.Creator)
                .WithMany(u => u.Campaigns)
                .HasForeignKey(c => c.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Activity>(entity =>
        {
            entity.ToTable("activities");
            entity.Property(a => a.Name).HasMaxLength(255).IsRequired();
            entity.Property(a => a.Status).HasMaxLength(30).IsRequired().HasDefaultValue("DRAFT");
            entity.Property(a => a.CreditDays).HasPrecision(3, 1);
            entity.Property(a => a.RequiresRegistration).IsRequired().HasDefaultValue(true);
            entity.Property(a => a.RejectionReason).HasMaxLength(500);
            entity.HasOne(a => a.Campaign)
                .WithMany(c => c.Activities)
                .HasForeignKey(a => a.CampaignId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(a => a.Organization)
                .WithMany()
                .HasForeignKey(a => a.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(a => a.Creator)
                .WithMany()
                .HasForeignKey(a => a.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(a => a.Approver)
                .WithMany()
                .HasForeignKey(a => a.ApprovedBy)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<ActivityCoordinator>(entity =>
        {
            entity.ToTable("activity_coordinators");
            entity.HasKey(ac => new { ac.ActivityId, ac.UserId });
            entity.HasOne(ac => ac.Activity)
                .WithMany(a => a.Coordinators)
                .HasForeignKey(ac => ac.ActivityId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(ac => ac.User)
                .WithMany()
                .HasForeignKey(ac => ac.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(ac => ac.Assigner)
                .WithMany()
                .HasForeignKey(ac => ac.AssignedBy)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(ac => ac.UserId).HasDatabaseName("idx_activity_coordinators_user_id");
        });

        modelBuilder.Entity<ActivityLocation>(entity =>
        {
            entity.ToTable("activity_locations");
            entity.Property(al => al.Name).HasMaxLength(255).IsRequired();
            entity.Property(al => al.Latitude).HasPrecision(10, 7);
            entity.Property(al => al.Longitude).HasPrecision(10, 7);
            entity.Property(al => al.AllowedRadiusMeters).HasPrecision(10, 2).HasDefaultValue(100.0m);
            entity.HasOne(al => al.Activity)
                .WithMany(a => a.Locations)
                .HasForeignKey(al => al.ActivityId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ActivityRegistration>(entity =>
        {
            entity.ToTable("activity_registrations");
            entity.Property(ar => ar.Status).HasMaxLength(30).IsRequired().HasDefaultValue("REGISTERED");
            entity.HasIndex(ar => new { ar.ActivityId, ar.VolunteerId }).IsUnique();
            entity.HasOne(ar => ar.Activity)
                .WithMany(a => a.Registrations)
                .HasForeignKey(ar => ar.ActivityId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(ar => ar.Volunteer)
                .WithMany(v => v.Registrations)
                .HasForeignKey(ar => ar.VolunteerId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(ar => ar.Approved)
                .WithMany()
                .HasForeignKey(ar => ar.ApprovedBy)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Attendance>(entity =>
        {
            entity.ToTable("attendances");
            entity.HasIndex(a => new { a.AttendanceSessionId, a.ActivityRegistrationId }).IsUnique();
            entity.Property(a => a.Latitude).HasPrecision(10, 7);
            entity.Property(a => a.Longitude).HasPrecision(10, 7);
            entity.Property(a => a.LocationAccuracyMeters).HasPrecision(10, 2);
            entity.Property(a => a.FaceSimilarity).HasPrecision(5, 4);
            entity.Property(a => a.CreditEarned).HasPrecision(4, 2);
            entity.Property(a => a.LocationStatus).HasMaxLength(30);
            entity.Property(a=> a.VerificationMethod).HasMaxLength(30);
            entity.Property(a => a.Status).HasMaxLength(30);
            entity.HasOne(a => a.AttendanceSession)
                .WithMany(s => s.Attendances)
                .HasForeignKey(a => a.AttendanceSessionId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(a => a.ActivityRegistration)
                .WithMany(ar => ar.Attendances)
                .HasForeignKey(a => a.ActivityRegistrationId)
                .OnDelete(DeleteBehavior.Cascade);  
            entity.HasOne(a => a.Reviewer)
                .WithMany()
                .HasForeignKey(a => a.ReviewedBy)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<AttendanceSession>(entity =>
        {
            entity.ToTable("attendance_sessions");
            entity.Property(s => s.Type).HasMaxLength(20).IsRequired();
            entity.HasOne(s => s.Activity)
                .WithMany(a => a.AttendanceSessions)
                .HasForeignKey(s => s.ActivityId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(s => s.Creator)
                .WithMany()
                .HasForeignKey(s => s.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Organization>().ToTable("organizations");
        modelBuilder.Entity<User>().ToTable("users");
        modelBuilder.Entity<Role>().ToTable("roles");

        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.ToTable("audit_logs");
            entity.HasKey(a => a.Id);
            entity.Property(a => a.Action).HasMaxLength(100).IsRequired();
            entity.Property(a => a.EntityType).HasMaxLength(100).IsRequired();
            entity.Property(a => a.EntityId);
            entity.Property(a => a.OldValues).HasColumnType("jsonb");
            entity.Property(a => a.NewValues).HasColumnType("jsonb");
            entity.Property(a => a.IpAddress).HasColumnType("inet");
            entity.Property(a => a.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(a => a.User)
                .WithMany()
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(a => a.UserId).HasDatabaseName("idx_audit_logs_user_id");
            entity.HasIndex(a => new { a.EntityType, a.EntityId }).HasDatabaseName("idx_audit_logs_entity");
        });

        modelBuilder.Entity<VolunteerCreditRecord>(entity =>
        {
            entity.ToTable("volunteer_credit_records");
            entity.HasKey(r => r.Id);
            entity.Property(r => r.CreditDays).HasPrecision(4, 2);
            entity.Property(r => r.RecordType).HasMaxLength(50).IsRequired();
            entity.Property(r => r.Status).HasMaxLength(30).IsRequired().HasDefaultValue("OFFICIAL");
            entity.Property(r => r.Reason).HasMaxLength(500);

            entity.HasOne(r => r.Volunteer)
                .WithMany(v => v.CreditRecords)
                .HasForeignKey(r => r.VolunteerId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(r => r.Activity)
                .WithMany()
                .HasForeignKey(r => r.ActivityId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(r => r.ActivityRegistration)
                .WithMany()
                .HasForeignKey(r => r.ActivityRegistrationId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(r => r.Awarder)
                .WithMany()
                .HasForeignKey(r => r.AwardedBy)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(r => r.VolunteerId).HasDatabaseName("idx_credit_records_volunteer_id");
            entity.HasIndex(r => new { r.ActivityRegistrationId, r.Status })
                .HasDatabaseName("idx_credit_records_registration_status");
        });

        modelBuilder.Entity<StaffProfile>(entity =>
        {
            entity.ToTable("staff_profiles");
            entity.HasKey(s => s.Id);
            entity.Property(s => s.FullName).HasMaxLength(200).IsRequired();
            entity.Property(s => s.StaffCode).HasMaxLength(50);
            entity.Property(s => s.Position).HasMaxLength(150);
            entity.Property(s => s.Phone).HasMaxLength(30);

            entity.HasOne(s => s.User)
                .WithOne(u => u.StaffProfile)
                .HasForeignKey<StaffProfile>(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(s => s.Organization)
                .WithMany()
                .HasForeignKey(s => s.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(s => s.UserId).IsUnique().HasDatabaseName("ux_staff_profiles_user_id");
            entity.HasIndex(s => s.OrganizationId).HasDatabaseName("idx_staff_profiles_organization_id");
        });
    }
}
