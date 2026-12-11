namespace VolunteerManagerment.Application.Common.Authorization;

public static class RoleCodes
{
    public const string SuperAdmin = "SUPER_ADMIN";
    public const string OrganizationAdmin = "ORGANIZATION_ADMIN";
    public const string Staff = "STAFF";
    public const string Volunteer = "VOLUNTEER";
}

public static class AuthPolicies
{
    /// <summary>Chỉ Quản trị viên cấp cao (Đoàn Trường).</summary>
    public const string RequireSuperAdmin = "RequireSuperAdmin";

    /// <summary>Quản trị viên cấp cao hoặc Cán bộ quản trị đơn vị.</summary>
    public const string RequireOrgAdmin = "RequireOrgAdmin";

    /// <summary>Quản trị viên, Cán bộ đơn vị hoặc Cán bộ hỗ trợ (STAFF).</summary>
    public const string RequireStaffOrAdmin = "RequireStaffOrAdmin";

    /// <summary>Tình nguyện viên (Sinh viên).</summary>
    public const string RequireVolunteer = "RequireVolunteer";
}
