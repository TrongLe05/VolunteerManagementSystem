using MediatR;
using VolunteerManagerment.Application.Features.Activities.DTOs;

namespace VolunteerManagerment.Application.Features.Activities.Queries.GetActivityCoordinators;

public record GetActivityCoordinatorsQuery(Guid ActivityId) : IRequest<List<ActivityCoordinatorDto>>;
