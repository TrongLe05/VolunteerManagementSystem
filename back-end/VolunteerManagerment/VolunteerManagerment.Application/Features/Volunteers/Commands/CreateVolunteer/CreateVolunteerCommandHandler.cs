using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Volunteers.DTOs;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Volunteers.Commands.CreateVolunteer;

public class CreateVolunteerCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IOrganizationRepository organizationRepository,
    IVolunteerRepository volunteerRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<CreateVolunteerCommand, VolunteerDto>
{
    public async Task<VolunteerDto> Handle(CreateVolunteerCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var roles = user.UserRoles.Select(r => r.Role.Code).ToList();
        if (roles.Contains("ORGANIZATION_ADMIN"))
        {
            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(request.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền thêm tình nguyện viên cho tổ chức này.");
        }
        else if (!roles.Contains("SUPER_ADMIN"))
        {
            throw new UnauthorizedAccessException("Bạn không có quyền thêm hồ sơ tình nguyện viên.");
        }

        var organization = await organizationRepository.GetByIdAsync(request.OrganizationId, cancellationToken)
            ?? throw new KeyNotFoundException("Tổ chức không tồn tại.");

        var fullName = request.FullName?.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
            throw new InvalidOperationException("Họ và tên không được để trống.");

        var normalizedEmail = request.Email?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalizedEmail) || !normalizedEmail.Contains('@') || !normalizedEmail.Contains('.'))
            throw new InvalidOperationException("Email không hợp lệ.");

        var existingByEmail = await volunteerRepository.GetByEmailAsync(normalizedEmail, cancellationToken);
        if (existingByEmail is not null)
            throw new InvalidOperationException($"Email '{normalizedEmail}' đã tồn tại trong danh sách tình nguyện viên.");

        var studentCode = string.IsNullOrWhiteSpace(request.StudentCode) ? null : request.StudentCode.Trim();
        if (!string.IsNullOrWhiteSpace(studentCode))
        {
            var existsCode = await volunteerRepository.IsStudentCodeExistsAsync(studentCode, null, cancellationToken);
            if (existsCode)
                throw new InvalidOperationException($"Mã số sinh viên '{studentCode}' đã được sử dụng.");
        }

        var normalizedGender = request.Gender?.Trim().ToUpperInvariant() switch
        {
            "NAM" or "MALE" => "MALE",
            "NỮ" or "NU" or "FEMALE" => "FEMALE",
            "KHÁC" or "OTHER" => "OTHER",
            _ => null
        };

        var now = DateTimeOffset.UtcNow;
        var volunteer = new Volunteer
        {
            Id = Guid.NewGuid(),
            OrganizationId = request.OrganizationId,
            VolunteerCode = $"TNV-{now:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}",
            Email = normalizedEmail,
            StudentCode = studentCode,
            FullName = fullName,
            ClassName = string.IsNullOrWhiteSpace(request.ClassName) ? null : request.ClassName.Trim(),
            Gender = normalizedGender,
            DateOfBirth = request.DateOfBirth,
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            JoinedAt = DateOnly.FromDateTime(now.UtcDateTime),
            IsActive = true,
            ConsentFaceAuth = false,
            CreatedAt = now,
            UpdatedAt = now
        };

        await volunteerRepository.AddAsync(volunteer, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new VolunteerDto(
            volunteer.Id,
            volunteer.UserId,
            volunteer.OrganizationId,
            organization.Name,
            volunteer.VolunteerCode,
            volunteer.StudentCode,
            volunteer.FullName,
            volunteer.Gender,
            volunteer.Phone,
            volunteer.ClassName,
            volunteer.DateOfBirth,
            volunteer.JoinedAt,
            volunteer.ConsentFaceAuth,
            volunteer.ConsentGivenAt,
            volunteer.Email,
            volunteer.IsActive
        );
    }
}
