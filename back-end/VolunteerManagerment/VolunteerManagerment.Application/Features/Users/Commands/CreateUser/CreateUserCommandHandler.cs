using MediatR;
using Microsoft.EntityFrameworkCore;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Domain.Entities;

namespace VolunteerManagerment.Application.Features.Users.Commands.CreateUser;

public class CreateUserCommandHandler(
    IApplicationDbContext context,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IOrganizationRepository organizationRepository,
    IPasswordHasher passwordHasher,
    IUnitOfWork unitOfWork
) : IRequestHandler<CreateUserCommand, Guid>
{
    public async Task<Guid> Handle(CreateUserCommand request, CancellationToken cancellationToken)
    {
        var currentUserId = currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Không xác định được danh tính người dùng.");

        var currentUser = await userRepository.GetByIdWithDetailsAsync(currentUserId, cancellationToken)
            ?? throw new UnauthorizedAccessException("Người dùng không tồn tại.");

        var currentUserRoles = currentUser.UserRoles.Select(ur => ur.Role.Code).ToList();
        var isSuperAdmin = currentUserRoles.Contains("SUPER_ADMIN");

        if (!isSuperAdmin)
        {
            if (!currentUserRoles.Contains("ORGANIZATION_ADMIN"))
            {
                throw new UnauthorizedAccessException("Bạn không có quyền tạo tài khoản người dùng.");
            }

            // Organization Admin cannot create Super Admin
            if (request.RoleCodes.Any(r => r.Equals("SUPER_ADMIN", StringComparison.OrdinalIgnoreCase)))
            {
                throw new UnauthorizedAccessException("Bạn không có quyền phân quyền Quản trị viên cấp cao (SUPER_ADMIN).");
            }

            // Check organization boundary
            var allowedOrgIds = await organizationRepository.GetSubOrganizationIdsAsync(currentUser.OrganizationId, cancellationToken);
            if (!allowedOrgIds.Contains(request.OrganizationId))
            {
                throw new UnauthorizedAccessException("Bạn chỉ có thể tạo tài khoản thuộc đơn vị Đoàn - Hội do bạn quản lý.");
            }
        }

        var normalizedUsername = request.Username.Trim().ToLower();
        var isUsernameExists = await context.Users
            .AnyAsync(u => u.Username.ToLower() == normalizedUsername, cancellationToken);
        if (isUsernameExists)
        {
            throw new InvalidOperationException($"Tên đăng nhập '{request.Username.Trim()}' đã được sử dụng.");
        }

        var normalizedEmail = request.Email.Trim().ToLower();
        var isEmailExists = await context.Users
            .AnyAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        if (isEmailExists)
        {
            throw new InvalidOperationException($"Địa chỉ email '{request.Email.Trim()}' đã được sử dụng.");
        }

        var orgExists = await context.Organizations
            .AnyAsync(o => o.Id == request.OrganizationId, cancellationToken);
        if (!orgExists)
        {
            throw new InvalidOperationException("Đơn vị tổ chức đã chọn không tồn tại.");
        }

        var normalizedRoleCodes = request.RoleCodes
            .Select(r => r.Trim().ToUpper())
            .Distinct()
            .ToList();

        var validRoles = await context.Roles
            .Where(r => normalizedRoleCodes.Contains(r.Code.ToUpper()))
            .ToListAsync(cancellationToken);

        if (validRoles.Count == 0)
        {
            throw new InvalidOperationException("Không tìm thấy vai trò hợp lệ nào trong hệ thống.");
        }

        var newUser = new User
        {
            Id = Guid.NewGuid(),
            Username = request.Username.Trim(),
            Email = request.Email.Trim(),
            PasswordHash = passwordHasher.HashPassword(request.Password),
            OrganizationId = request.OrganizationId,
            IsActive = request.IsActive,
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow,
        };

        foreach (var role in validRoles)
        {
            newUser.UserRoles.Add(new UserRole
            {
                UserId = newUser.Id,
                RoleId = role.Id
            });
        }

        await context.Users.AddAsync(newUser, cancellationToken);

        // Phân tách hồ sơ theo vai trò: VOLUNTEER -> bảng volunteers; Cán bộ (STAFF / ADMIN) -> bảng staff_profiles
        var isVolunteerRole = validRoles.Any(r => r.Code == "VOLUNTEER");
        if (isVolunteerRole)
        {
            var importedVolunteer = await context.Volunteers
                .FirstOrDefaultAsync(
                    v => v.Email != null && v.Email.ToLower() == normalizedEmail && v.UserId == null,
                    cancellationToken);

            if (importedVolunteer is not null)
            {
                // Tự động liên kết tài khoản vừa tạo với hồ sơ đã import từ Excel, giữ nguyên MSSV và Lớp
                importedVolunteer.UserId = newUser.Id;
                if (string.IsNullOrWhiteSpace(importedVolunteer.FullName) && !string.IsNullOrWhiteSpace(request.FullName))
                    importedVolunteer.FullName = request.FullName.Trim();
                if (string.IsNullOrWhiteSpace(importedVolunteer.StudentCode) && !string.IsNullOrWhiteSpace(request.StudentCode))
                    importedVolunteer.StudentCode = request.StudentCode.Trim();
                if (string.IsNullOrWhiteSpace(importedVolunteer.Phone) && !string.IsNullOrWhiteSpace(request.Phone))
                    importedVolunteer.Phone = request.Phone.Trim();
                importedVolunteer.IsActive = newUser.IsActive;
                importedVolunteer.UpdatedAt = DateTimeOffset.UtcNow;
            }
            else
            {
                var volunteer = new Volunteer
                {
                    Id = Guid.NewGuid(),
                    UserId = newUser.Id,
                    OrganizationId = newUser.OrganizationId,
                    VolunteerCode = !string.IsNullOrWhiteSpace(request.StudentCode)
                        ? request.StudentCode.Trim()
                        : $"TNV-{DateTimeOffset.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}",
                    Email = normalizedEmail,
                    FullName = !string.IsNullOrWhiteSpace(request.FullName)
                        ? request.FullName.Trim()
                        : newUser.Username,
                    StudentCode = string.IsNullOrWhiteSpace(request.StudentCode) ? null : request.StudentCode.Trim(),
                    Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
                    IsActive = newUser.IsActive,
                    CreatedAt = DateTimeOffset.UtcNow,
                    UpdatedAt = DateTimeOffset.UtcNow
                };
                await context.Volunteers.AddAsync(volunteer, cancellationToken);
            }
        }
        else if (!string.IsNullOrWhiteSpace(request.FullName) || !string.IsNullOrWhiteSpace(request.Phone) || !string.IsNullOrWhiteSpace(request.StudentCode))
        {
            var staffProfile = new StaffProfile
            {
                Id = Guid.NewGuid(),
                UserId = newUser.Id,
                OrganizationId = newUser.OrganizationId,
                FullName = !string.IsNullOrWhiteSpace(request.FullName)
                    ? request.FullName.Trim()
                    : newUser.Username,
                StaffCode = string.IsNullOrWhiteSpace(request.StudentCode) ? null : request.StudentCode.Trim(),
                Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
                IsActive = newUser.IsActive,
                CreatedAt = DateTimeOffset.UtcNow,
                UpdatedAt = DateTimeOffset.UtcNow
            };
            await context.StaffProfiles.AddAsync(staffProfile, cancellationToken);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return newUser.Id;
    }
}
