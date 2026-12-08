using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Resend;
using VolunteerManagerment.Application.Common.Interfaces;

namespace VolunteerManagerment.Infrastructure.Services;

public class ResendEmailService(
    IResend resend,
    IConfiguration configuration,
    ILogger<ResendEmailService> logger
) : IEmailService
{
    public async Task SendPasswordResetEmailAsync(string toEmail, string resetCode, CancellationToken cancellationToken = default)
    {
        try
        {
            var fromAddress = configuration["Resend:FromEmail"] ?? "Volunteer System <onboarding@resend.dev>";
            var message = new EmailMessage
            {
                From = fromAddress,
                To = { toEmail },
                Subject = "[Volunteer System] Mã xác nhận đặt lại mật khẩu",
                HtmlBody = $"""
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
  
                            <h2 style="color: #2563eb; text-align: center;">HỆ THỐNG QUẢN LÝ TÌNH NGUYỆN</h2>
                            <p>Xin chào,</p>
                            <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản liên kết với email này.</p>
                            <div style="text-align: center; margin: 30px 0;">
                                <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #1e293b; background-color: #f1f5f9; padding: 12px 24px; border-radius: 8px; border: 1px dashed #94a3b8;">
                                    {resetCode}
                                </span>
                            </div>
                            <p style="color: #64748b; font-size: 14px;">Mã OTP này có hiệu lực trong vòng <strong>15 phút</strong>. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>
                            <p style="color: #64748b; font-size: 14px;">Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
                            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                            <p style="text-align: center; color: #94a3b8; font-size: 12px;">© 2026 Volunteer Management System. All rights reserved.</p>
                        </div>
                    """
            };

            await resend.EmailSendAsync(message, cancellationToken);
            logger.LogInformation("Đã gửi email OTP thành công tới: {Email}", toEmail);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Lỗi khi gửi email OTP tới: {Email}", toEmail);
            throw;
        }
    }

    public async Task SendEmailVerificationLinkAsync(string toEmail, string verificationToken, CancellationToken cancellationToken = default)
    {
        try
        {
            var frontendBaseUrl = (configuration["App:FrontendUrl"] ?? "http://localhost:5173").TrimEnd('/');
            var verificationUrl = $"{frontendBaseUrl}/verify-email?token={Uri.EscapeDataString(verificationToken)}";
            var fromAddress = configuration["Resend:FromEmail"] ?? "Volunteer System <onboarding@resend.dev>";
            var message = new EmailMessage
            {
                From = fromAddress,
                To = { toEmail },
                Subject = "[Volunteer System] Xác thực địa chỉ email tài khoản",
                HtmlBody = $"""
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
                            <h2 style="color: #16317e; text-align: center; margin-top: 0;">HỆ THỐNG QUẢN LÝ TÌNH NGUYỆN DThU</h2>
                            <p style="color: #1e293b; font-size: 15px;">Xin chào,</p>
                            <p style="color: #334155; font-size: 14px; line-height: 1.6;">
                                Cảm ơn bạn đã đăng ký tài khoản tại Hệ thống Quản lý Tình nguyện viên. Vui lòng bấm vào nút bên dưới để xác thực địa chỉ email và tự động liên kết với hồ sơ tình nguyện viên của bạn:
                            </p>
                            <div style="text-align: center; margin: 28px 0;">
                                <a href="{verificationUrl}" style="display: inline-block; background-color: #16317e; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 15px; padding: 12px 28px; border-radius: 8px;">
                                    Xác thực Email ngay
                                </a>
                            </div>
                            <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                                Nếu nút trên không hoạt động, hãy sao chép và dán đường dẫn sau vào trình duyệt:
                            </p>
                            <p style="word-break: break-all; background-color: #f8fafc; padding: 10px 12px; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 12px; color: #1d4ed8;">
                                {verificationUrl}
                            </p>
                            <p style="color: #64748b; font-size: 13px;">Đường dẫn xác thực có hiệu lực trong vòng <strong>24 giờ</strong>. Nếu bạn không thực hiện đăng ký này, vui lòng bỏ qua email.</p>
                            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                            <p style="text-align: center; color: #94a3b8; font-size: 12px;">© 2026 Đoàn Thanh niên - Hội Sinh viên Trường Đại học Đồng Tháp.</p>
                        </div>
                    """
            };

            await resend.EmailSendAsync(message, cancellationToken);
            logger.LogInformation("Đã gửi email xác thực tài khoản tới: {Email}", toEmail);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Lỗi khi gửi email xác thực tới: {Email}", toEmail);
            throw;
        }
    }
}
