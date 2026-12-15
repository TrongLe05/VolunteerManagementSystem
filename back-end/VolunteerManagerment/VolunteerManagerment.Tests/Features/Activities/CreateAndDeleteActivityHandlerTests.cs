using FluentAssertions;
using Moq;
using VolunteerManagerment.Application.Common.Interfaces;
using VolunteerManagerment.Application.Common.Interfaces.Repositories;
using VolunteerManagerment.Application.Features.Activities.Commands.CreateActivity;
using VolunteerManagerment.Application.Features.Activities.Commands.DeleteActivity;
using VolunteerManagerment.Domain.Entities;
using Xunit;

namespace VolunteerManagerment.Tests.Features.Activities;

public class CreateAndDeleteActivityHandlerTests
{
    private readonly Mock<ICurrentUserService> _currentUserServiceMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IOrganizationRepository> _organizationRepositoryMock = new();
    private readonly Mock<IActivityRepository> _activityRepositoryMock = new();
    private readonly Mock<ICampaignRepository> _campaignRepositoryMock = new();
    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();

    [Fact]
    public async Task CreateActivity_WhenSuperAdminAndDatesWithinCampaign_ShouldCreateOpenActivityWithLocations()
    {
        var userId = Guid.NewGuid();
        var campaignId = Guid.NewGuid();

        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "SUPER_ADMIN" } } }
            });

        var todayVn = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7)).DateTime);
        var startTime = DateTimeOffset.UtcNow.AddDays(5);
        var endTime = startTime.AddHours(4);
        var deadline = startTime.AddHours(-2);

        _campaignRepositoryMock.Setup(r => r.GetByIdAsync(campaignId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Campaign
            {
                Id = campaignId,
                OrganizationId = Guid.NewGuid(),
                StartDate = todayVn,
                EndDate = todayVn.AddDays(30),
                Status = "ACTIVE"
            });

        var handler = new CreateActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _campaignRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var command = new CreateActivityCommand(
            CampaignId: campaignId,
            Name: "Ra quân Chủ Nhật Xanh",
            Description: "Dọn vệ sinh khuôn viên trường",
            StartTime: startTime,
            EndTime: endTime,
            Capacity: 100,
            CreditDays: 0.5m,
            Locations: new List<CreateActivityLocationRequest>
            {
                new("Cổng A ĐH Đồng Tháp", "783 Phạm Hữu Lầu", 10.4602m, 105.6426m, 150m)
            },
            RegistrationDeadline: deadline
        );

        var result = await handler.Handle(command, CancellationToken.None);

        result.Should().NotBeEmpty();
        _activityRepositoryMock.Verify(r => r.AddAsync(It.Is<Activity>(a =>
            a.CampaignId == campaignId &&
            a.Name == "Ra quân Chủ Nhật Xanh" &&
            a.Status == "APPROVED" &&
            a.Locations.Count == 1
        ), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateActivity_WhenDatesOutsideCampaignRange_ShouldThrowInvalidOperationException()
    {
        var userId = Guid.NewGuid();
        var campaignId = Guid.NewGuid();

        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "SUPER_ADMIN" } } }
            });

        var todayVn = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7)).DateTime);
        var outsideStart = DateTimeOffset.UtcNow.AddDays(40);
        var outsideEnd = outsideStart.AddHours(4);

        _campaignRepositoryMock.Setup(r => r.GetByIdAsync(campaignId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Campaign
            {
                Id = campaignId,
                StartDate = todayVn,
                EndDate = todayVn.AddDays(20),
                Status = "ACTIVE"
            });

        var handler = new CreateActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _campaignRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var command = new CreateActivityCommand(
            CampaignId: campaignId,
            Name: "Hoạt động Lệch Ngày",
            Description: null,
            StartTime: outsideStart,
            EndTime: outsideEnd,
            Capacity: 50,
            CreditDays: 0.5m,
            Locations: [],
            RegistrationDeadline: outsideStart.AddHours(-1)
        );

        var act = () => handler.Handle(command, CancellationToken.None);
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Thời gian hoạt động phải nằm trong khoảng thời gian của chiến dịch*");
    }

    [Fact]
    public async Task DeleteActivity_WhenSuperAdmin_ShouldDeleteAndSave()
    {
        var userId = Guid.NewGuid();
        var activityId = Guid.NewGuid();
        var activity = new Activity
        {
            Id = activityId,
            Campaign = new Campaign { OrganizationId = Guid.NewGuid() }
        };

        _activityRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(activityId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(activity);
        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "SUPER_ADMIN" } } }
            });

        var handler = new DeleteActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var result = await handler.Handle(new DeleteActivityCommand(activityId), CancellationToken.None);

        result.Should().BeTrue();
        _activityRepositoryMock.Verify(r => r.Delete(activity), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateActivity_WithoutCampaignAndWithoutRegistration_ShouldSucceed()
    {
        var userId = Guid.NewGuid();
        var orgId = Guid.NewGuid();

        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                OrganizationId = orgId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "ORGANIZATION_ADMIN" } } }
            });
        _organizationRepositoryMock.Setup(r => r.GetByIdAsync(orgId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Organization { Id = orgId, Name = "Đoàn Khoa CNTT" });
        _organizationRepositoryMock.Setup(r => r.GetSubOrganizationIdsAsync(orgId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Guid> { orgId });

        var handler = new CreateActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _campaignRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var command = new CreateActivityCommand(
            CampaignId: null,
            Name: "Dọn vệ sinh khuôn viên đột xuất",
            Description: "Tham gia tự do không cần đăng ký trước",
            StartTime: DateTimeOffset.UtcNow.AddDays(1),
            EndTime: DateTimeOffset.UtcNow.AddDays(1).AddHours(3),
            Capacity: null,
            CreditDays: 0.5m,
            Locations: null,
            OrganizationId: orgId,
            RequiresRegistration: false
        );

        var result = await handler.Handle(command, CancellationToken.None);

        result.Should().NotBeEmpty();
        _activityRepositoryMock.Verify(r => r.AddAsync(It.Is<Activity>(a =>
            a.CampaignId == null &&
            a.OrganizationId == orgId &&
            a.RequiresRegistration == false &&
            a.RegistrationDeadline == null &&
            a.Status == "DRAFT"
        ), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateActivity_WhenStartDateIsBeforeToday_ShouldThrowInvalidOperationException()
    {
        var userId = Guid.NewGuid();
        var orgId = Guid.NewGuid();
        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                OrganizationId = orgId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "SUPER_ADMIN" } } }
            });
        _organizationRepositoryMock.Setup(r => r.GetByIdAsync(orgId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Organization { Id = orgId, Name = "Đoàn Trường" });

        var handler = new CreateActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _campaignRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var command = new CreateActivityCommand(
            CampaignId: null,
            Name: "Hoạt động quá khứ",
            Description: null,
            StartTime: DateTimeOffset.UtcNow.AddDays(-2),
            EndTime: DateTimeOffset.UtcNow.AddDays(-1),
            Capacity: 50,
            CreditDays: 1m,
            Locations: null,
            OrganizationId: orgId,
            RequiresRegistration: false
        );

        var act = () => handler.Handle(command, CancellationToken.None);
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Ngày bắt đầu hoạt động phải lớn hơn hoặc bằng ngày hiện tại*");
    }

    [Fact]
    public async Task CreateActivity_WhenRequiresRegistrationAndDeadlineMissing_ShouldThrowInvalidOperationException()
    {
        var userId = Guid.NewGuid();
        var orgId = Guid.NewGuid();
        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                OrganizationId = orgId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "SUPER_ADMIN" } } }
            });
        _organizationRepositoryMock.Setup(r => r.GetByIdAsync(orgId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Organization { Id = orgId, Name = "Đoàn Trường" });

        var handler = new CreateActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _campaignRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var command = new CreateActivityCommand(
            CampaignId: null,
            Name: "Hoạt động thiếu hạn chót",
            Description: null,
            StartTime: DateTimeOffset.UtcNow.AddDays(2),
            EndTime: DateTimeOffset.UtcNow.AddDays(2).AddHours(3),
            Capacity: 50,
            CreditDays: 1m,
            Locations: null,
            OrganizationId: orgId,
            RequiresRegistration: true,
            RegistrationDeadline: null
        );

        var act = () => handler.Handle(command, CancellationToken.None);
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Vui lòng chọn hạn chót đăng ký*");
    }

    [Fact]
    public async Task CreateActivity_WhenRegistrationDeadlineAfterStartTime_ShouldThrowInvalidOperationException()
    {
        var userId = Guid.NewGuid();
        var orgId = Guid.NewGuid();
        _currentUserServiceMock.Setup(s => s.UserId).Returns(userId);
        _userRepositoryMock.Setup(r => r.GetByIdWithDetailsAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User
            {
                Id = userId,
                OrganizationId = orgId,
                UserRoles = new List<UserRole> { new() { Role = new Role { Code = "SUPER_ADMIN" } } }
            });
        _organizationRepositoryMock.Setup(r => r.GetByIdAsync(orgId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Organization { Id = orgId, Name = "Đoàn Trường" });

        var handler = new CreateActivityCommandHandler(
            _currentUserServiceMock.Object,
            _userRepositoryMock.Object,
            _organizationRepositoryMock.Object,
            _activityRepositoryMock.Object,
            _campaignRepositoryMock.Object,
            _unitOfWorkMock.Object
        );

        var startTime = DateTimeOffset.UtcNow.AddDays(2);
        var command = new CreateActivityCommand(
            CampaignId: null,
            Name: "Hoạt động hạn chót sau giờ bắt đầu",
            Description: null,
            StartTime: startTime,
            EndTime: startTime.AddHours(4),
            Capacity: 50,
            CreditDays: 1m,
            Locations: null,
            OrganizationId: orgId,
            RequiresRegistration: true,
            RegistrationDeadline: startTime.AddMinutes(30)
        );

        var act = () => handler.Handle(command, CancellationToken.None);
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Hạn chót đăng ký phải nhỏ hơn hoặc bằng thời gian bắt đầu hoạt động*");
    }
}
