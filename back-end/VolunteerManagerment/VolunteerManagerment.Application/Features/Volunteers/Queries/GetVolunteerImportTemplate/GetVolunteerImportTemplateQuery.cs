using MediatR;

namespace VolunteerManagerment.Application.Features.Volunteers.Queries.GetVolunteerImportTemplate;

public record GetVolunteerImportTemplateQuery : IRequest<byte[]>;
