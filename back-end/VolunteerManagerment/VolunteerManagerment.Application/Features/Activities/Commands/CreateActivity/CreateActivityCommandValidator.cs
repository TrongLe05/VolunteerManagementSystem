using FluentValidation;

namespace VolunteerManagerment.Application.Features.Activities.Commands.CreateActivity;

public class CreateActivityCommandValidator : AbstractValidator<CreateActivityCommand>
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    public CreateActivityCommandValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên hoạt động không được trống.");
        RuleFor(x => x.StartTime)
            .Must(startTime =>
            {
                var todayVn = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(VietnamOffset).DateTime);
                var startDateVn = DateOnly.FromDateTime(startTime.ToOffset(VietnamOffset).DateTime);
                return startDateVn >= todayVn;
            })
            .WithMessage("Ngày bắt đầu hoạt động phải lớn hơn hoặc bằng ngày hiện tại.");
        RuleFor(x => x.EndTime)
            .GreaterThan(x => x.StartTime).WithMessage("Thời gian kết thúc phải lớn hơn thời gian bắt đầu.");
        When(x => x.RequiresRegistration, () =>
        {
            RuleFor(x => x.RegistrationDeadline)
                .NotNull().WithMessage("Vui lòng chọn hạn chót đăng ký cho hoạt động có yêu cầu đăng ký.")
                .Must(deadline => !deadline.HasValue || deadline.Value > DateTimeOffset.UtcNow)
                .WithMessage("Hạn chót đăng ký phải lớn hơn thời điểm hiện tại.")
                .Must((cmd, deadline) => !deadline.HasValue || deadline.Value <= cmd.StartTime)
                .WithMessage("Hạn chót đăng ký phải nhỏ hơn hoặc bằng thời gian bắt đầu hoạt động.");
        });
        RuleFor(x => x.CreditDays)
            .GreaterThanOrEqualTo(0).WithMessage("Số ngày tín chỉ phải lớn hơn hoặc bằng 0.");
        RuleFor(x => x.Capacity)
            .GreaterThanOrEqualTo(0).WithMessage("Số lượng tính nguyện viên phải lớn hơn hoặc bằng 0.");
        RuleForEach(x => x.Locations).ChildRules(locaion =>
        {
            locaion.RuleFor(x => x.Name)
                .NotEmpty().WithMessage("Tên địa điểm không được trống.");
            locaion.RuleFor(x => x.Latitude)
                .InclusiveBetween(-90, 90).WithMessage("Vĩ độ phải nằm trong khoảng từ -90 đến 90.");
            locaion.RuleFor(x => x.Longitude)
                .InclusiveBetween(-180, 180).WithMessage("Kinh độ phải nằm trong khoảng từ -180 đến 180.");
            locaion.RuleFor(x => x.AllowedRadiusMeters)
                .GreaterThan(0).WithMessage("Bán kính cho phép phải lớn hơn 0.");
        });
    }
}
