namespace VolunteerManagerment.Application.Features.Auth.DTOs;

public record StaffProfileDto(
    Guid? Id,
    Guid UserId,
    string Username,
    string Email,
    string? AvatarUrl,
    Guid OrganizationId,
    string OrganizationName,
    List<string> Roles,
    string FullName,
    string? StaffCode,
    string? Position,
    string? Phone,
    bool IsActive,
    DateTimeOffset? UpdatedAt
);
