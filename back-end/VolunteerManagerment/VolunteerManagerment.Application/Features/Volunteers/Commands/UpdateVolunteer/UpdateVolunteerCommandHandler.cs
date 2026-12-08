using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Volunteers.DTOs;

namespace VolunteerManagerment.Application.Features.Volunteers.Commands.UpdateVolunteer;

public class UpdateVolunteerCommandHandler(
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IOrganizationRepository organizationRepository,
    IVolunteerRepository volunteerRepository,
    IUnitOfWork unitOfWork
) : IRequestHandler<UpdateVolunteerCommand, VolunteerDto>
{
    public async Task<VolunteerDto> Handle(UpdateVolunteerCommand request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được người dùng.");

        var user = await userRepository.GetByIdWithDetailsAsync(userId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var volunteer = await volunteerRepository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException("Không tìm thấy hồ sơ tình nguyện viên.");

        var roles = user.UserRoles.Select(r => r.Role.Code).ToList();
        if (roles.Contains("ORGANIZATION_ADMIN"))
        {
            var allowedOrgs = await organizationRepository.GetSubOrganizationIdsAsync(user.OrganizationId, cancellationToken);
            if (!allowedOrgs.Contains(volunteer.OrganizationId) || !allowedOrgs.Contains(request.OrganizationId))
                throw new UnauthorizedAccessException("Bạn không có quyền cập nhật hồ sơ tình nguyện viên này.");
        }
        else if (!roles.Contains("SUPER_ADMIN"))
        {
            throw new UnauthorizedAccessException("Bạn không có quyền cập nhật hồ sơ tình nguyện viên.");
        }

        var organization = await organizationRepository.GetByIdAsync(request.OrganizationId, cancellationToken)
            ?? throw new KeyNotFoundException("Tổ chức không tồn tại.");

        var fullName = request.FullName?.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
            throw new InvalidOperationException("Họ và tên không được để trống.");

        string? normalizedEmail = null;
        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            normalizedEmail = request.Email.Trim().ToLowerInvariant();
            if (!normalizedEmail.Contains('@') || !normalizedEmail.Contains('.'))
                throw new InvalidOperationException("Email không hợp lệ.");

            var existingByEmail = await volunteerRepository.GetByEmailAsync(normalizedEmail, cancellationToken);
            if (existingByEmail is not null && existingByEmail.Id != volunteer.Id)
                throw new InvalidOperationException($"Email '{normalizedEmail}' đã được sử dụng bởi hồ sơ khác.");
        }

        var studentCode = string.IsNullOrWhiteSpace(request.StudentCode) ? null : request.StudentCode.Trim();
        if (!string.IsNullOrWhiteSpace(studentCode))
        {
            var existsCode = await volunteerRepository.IsStudentCodeExistsAsync(studentCode, volunteer.Id, cancellationToken);
            if (existsCode)
                throw new InvalidOperationException($"Mã số sinh viên '{studentCode}' đã được sử dụng bởi hồ sơ khác.");
        }

        var normalizedGender = request.Gender?.Trim().ToUpperInvariant() switch
        {
            "NAM" or "MALE" => "MALE",
            "NỮ" or "NU" or "FEMALE" => "FEMALE",
            "KHÁC" or "OTHER" => "OTHER",
            _ => null
        };

        volunteer.OrganizationId = request.OrganizationId;
        volunteer.FullName = fullName;
        volunteer.Email = normalizedEmail;
        volunteer.StudentCode = studentCode;
        volunteer.ClassName = string.IsNullOrWhiteSpace(request.ClassName) ? null : request.ClassName.Trim();
        volunteer.Gender = normalizedGender;
        volunteer.DateOfBirth = request.DateOfBirth;
        volunteer.Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
        volunteer.IsActive = request.IsActive;
        volunteer.UpdatedAt = DateTimeOffset.UtcNow;

        volunteerRepository.Update(volunteer);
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
