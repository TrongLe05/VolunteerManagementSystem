using System.Security.Claims;
using FluentAssertions;
using Microsoft.AspNetCore.Authorization;
using VolunteerManagerment.API.Authorization;
using VolunteerManagerment.Application.Common.Authorization;
using Xunit;

namespace VolunteerManagerment.Tests.Api;

public class AllowedRolesAuthorizationHandlerTests
{
    private readonly AllowedRolesAuthorizationHandler _handler = new();

    private static ClaimsPrincipal CreatePrincipal(Guid? userId, params string[] roles)
    {
        var claims = new List<Claim>();
        if (userId.HasValue)
            claims.Add(new Claim(ClaimTypes.NameIdentifier, userId.Value.ToString()));
        foreach (var role in roles)
            claims.Add(new Claim(ClaimTypes.Role, role));

        var identity = new ClaimsIdentity(claims, authenticationType: "TestAuth");
        return new ClaimsPrincipal(identity);
    }

    [Fact]
    public async Task HandleAsync_WhenAuthenticatedWithMatchingRole_ShouldSucceed()
    {
        var requirement = new AllowedRolesRequirement(RoleCodes.SuperAdmin, RoleCodes.OrganizationAdmin);
        var user = CreatePrincipal(Guid.NewGuid(), RoleCodes.OrganizationAdmin);
        var context = new AuthorizationHandlerContext([requirement], user, resource: null);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeTrue();
    }

    [Fact]
    public async Task HandleAsync_WhenRoleNotAllowed_ShouldNotSucceed()
    {
        var requirement = new AllowedRolesRequirement(RoleCodes.SuperAdmin);
        var user = CreatePrincipal(Guid.NewGuid(), RoleCodes.Staff);
        var context = new AuthorizationHandlerContext([requirement], user, resource: null);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }

    [Fact]
    public async Task HandleAsync_WhenUserIdClaimMissing_ShouldNotSucceed()
    {
        var requirement = new AllowedRolesRequirement(RoleCodes.SuperAdmin);
        var user = CreatePrincipal(null, RoleCodes.SuperAdmin);
        var context = new AuthorizationHandlerContext([requirement], user, resource: null);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }

    [Fact]
    public async Task HandleAsync_WhenUnauthenticated_ShouldNotSucceed()
    {
        var requirement = new AllowedRolesRequirement(RoleCodes.Volunteer);
        var user = new ClaimsPrincipal(new ClaimsIdentity());
        var context = new AuthorizationHandlerContext([requirement], user, resource: null);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }
}
