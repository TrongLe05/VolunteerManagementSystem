using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Features.Activities.DTOs;

namespace VolunteerManagerment.Application.Features.Activities.Queries.GetActivityCoordinators;

public class GetActivityCoordinatorsQueryHandler(
    IApplicationDbContext context
) : IRequestHandler<GetActivityCoordinatorsQuery, List<ActivityCoordinatorDto>>
{
    public async Task<List<ActivityCoordinatorDto>> Handle(GetActivityCoordinatorsQuery request, CancellationToken cancellationToken)
    {
        var items = await context.ActivityCoordinators
            .AsNoTracking()
            .Include(ac => ac.User)
            .Include(ac => ac.Assigner)
            .Where(ac => ac.ActivityId == request.ActivityId)
            .OrderByDescending(ac => ac.AssignedAt)
            .Select(ac => new
            {
                ac.UserId,
                ac.User.Username,
                ac.User.Email,
                ac.AssignedBy,
                AssignedByName = ac.Assigner.Username,
                ac.AssignedAt
            })
            .ToListAsync(cancellationToken);

        var userIds = items.Select(i => i.UserId).ToList();
        var fullNameMap = await context.StaffProfiles
            .AsNoTracking()
            .Where(s => userIds.Contains(s.UserId))
            .ToDictionaryAsync(s => s.UserId, s => s.FullName, cancellationToken);

        return items.Select(i => new ActivityCoordinatorDto(
            UserId: i.UserId,
            Username: i.Username,
            Email: i.Email,
            FullName: fullNameMap.GetValueOrDefault(i.UserId),
            AssignedBy: i.AssignedBy,
            AssignedByName: i.AssignedByName,
            AssignedAt: i.AssignedAt
        )).ToList();
    }
}
