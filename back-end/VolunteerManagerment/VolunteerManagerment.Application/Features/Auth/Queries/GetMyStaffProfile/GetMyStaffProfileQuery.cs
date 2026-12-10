using MediatR;
using VolunteerManagerment.Application.Features.Auth.DTOs;

namespace VolunteerManagerment.Application.Features.Auth.Queries.GetMyStaffProfile;

public record GetMyStaffProfileQuery : IRequest<StaffProfileDto>;
