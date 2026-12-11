using Microsoft.AspNetCore.Authorization;
using VolunteerManagerment.Application.Common.Authorization;

namespace VolunteerManagerment.API.Authorization;

public static class AuthorizationExtensions
{
    public static IServiceCollection AddAppAuthorization(this IServiceCollection services)
    {
        services.AddSingleton<IAuthorizationHandler, AllowedRolesAuthorizationHandler>();

        services.AddAuthorizationBuilder()
            .AddPolicy(AuthPolicies.RequireSuperAdmin, policy =>
                policy.AddRequirements(new AllowedRolesRequirement(RoleCodes.SuperAdmin)))
            .AddPolicy(AuthPolicies.RequireOrgAdmin, policy =>
                policy.AddRequirements(new AllowedRolesRequirement(
                    RoleCodes.SuperAdmin,
                    RoleCodes.OrganizationAdmin)))
            .AddPolicy(AuthPolicies.RequireStaffOrAdmin, policy =>
                policy.AddRequirements(new AllowedRolesRequirement(
                    RoleCodes.SuperAdmin,
                    RoleCodes.OrganizationAdmin,
                    RoleCodes.Staff)))
            .AddPolicy(AuthPolicies.RequireVolunteer, policy =>
                policy.AddRequirements(new AllowedRolesRequirement(RoleCodes.Volunteer)));

        return services;
    }
}
