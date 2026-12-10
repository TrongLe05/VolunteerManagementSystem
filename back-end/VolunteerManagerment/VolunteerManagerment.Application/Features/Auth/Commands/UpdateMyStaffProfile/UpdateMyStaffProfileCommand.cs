using MediatR;
using VolunteerManagerment.Application.Features.Auth.DTOs;

namespace VolunteerManagerment.Application.Features.Auth.Commands.UpdateMyStaffProfile;

public record UpdateMyStaffProfileCommand(
    string FullName,
    string? StaffCode,
    string? Position,
    string? Phone
) : IRequest<StaffProfileDto>;
