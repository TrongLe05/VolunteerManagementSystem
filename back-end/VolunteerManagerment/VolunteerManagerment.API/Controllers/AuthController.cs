using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VolunteerManagerment.Application.Common.Authorization;
using VolunteerManagerment.Application.Features.Auth.Commands.ChangePassword;
using VolunteerManagerment.Application.Features.Auth.Commands.ForgotPassword;
using VolunteerManagerment.Application.Features.Auth.Commands.GoogleLogin;
using VolunteerManagerment.Application.Features.Auth.Commands.Login;
using VolunteerManagerment.Application.Features.Auth.Commands.Logout;
using VolunteerManagerment.Application.Features.Auth.Commands.RefreshTokens;
using VolunteerManagerment.Application.Features.Auth.Commands.Register;
using VolunteerManagerment.Application.Features.Auth.Commands.ResendVerificationEmail;
using VolunteerManagerment.Application.Features.Auth.Commands.ResetPassword;
using VolunteerManagerment.Application.Features.Auth.Commands.UpdateMyStaffProfile;
using VolunteerManagerment.Application.Features.Auth.Commands.UploadAvatar;
using VolunteerManagerment.Application.Features.Auth.Commands.VerifyEmail;
using VolunteerManagerment.Application.Features.Auth.Commands.VerifyOtp;
using VolunteerManagerment.Application.Features.Auth.Queries.GetMyStaffProfile;
using VolunteerManagerment.Application.Features.Auth.Query.GetMe;

namespace VolunteerManagerment.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(ISender sender) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout([FromBody] LogoutCommand command, CancellationToken cancellationToken)
    {
        await sender.Send(command, cancellationToken);

        return NoContent();
    }

    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetMe(CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetMeQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("me/staff-profile")]
    [Authorize(Policy = AuthPolicies.RequireStaffOrAdmin)]
    public async Task<IActionResult> GetMyStaffProfile(CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetMyStaffProfileQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpPut("me/staff-profile")]
    [Authorize(Policy = AuthPolicies.RequireStaffOrAdmin)]
    public async Task<IActionResult> UpdateMyStaffProfile([FromBody] UpdateMyStaffProfileCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("me/avatar")]
    [Authorize]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadAvatar([FromForm] IFormFile file, CancellationToken cancellationToken)
    {
        using var stream = file.OpenReadStream();
        var command = new UploadAvatarCommand(stream, file.FileName, file.ContentType);
        var result = await sender.Send(command, cancellationToken);
        return Ok(new { avatarUrl = result });
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }


    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("verify-otp")]
    [AllowAnonymous]
    public async Task<IActionResult> VerifyOtp([FromBody] VerifyOtpCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("verify-email")]
    [AllowAnonymous]
    public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("resend-verification")]
    [AllowAnonymous]
    public async Task<IActionResult> ResendVerificationEmail([FromBody] ResendVerificationEmailCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(new { success = result, message = "Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư của bạn." });
    }
    [HttpPost("google")]
    [AllowAnonymous]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginCommand command, CancellationToken cancellationToken)
    {
        var result = await sender.Send(command, cancellationToken);
        return Ok(result);
    }
}
