using System.Net;
using System.Net.Mail;
using System.Text;
using Microsoft.Extensions.Options;

namespace CampusMate.Api.Modules.Identity;

internal sealed class SmtpOptions
{
    public string? Host { get; set; }
    public int? Port { get; set; }
    public bool? EnableSsl { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string? From { get; set; }
}

internal sealed class SmtpIdentityEmailSender(IOptions<SmtpOptions> options, IHostEnvironment environment)
    : IIdentityEmailSender
{
    public async Task SendCodeAsync(string email, string code, CodePurpose purpose, CancellationToken ct)
    {
        var smtp = options.Value;
        var development = environment.IsDevelopment();
        var host = smtp.Host ?? (development ? "127.0.0.1" : null);
        var from = smtp.From ?? (development ? "no-reply@campusmate.test" : null);
        var port = smtp.Port ?? (development ? 1025 : 587);
        var enableSsl = smtp.EnableSsl ?? !development;
        var authenticate = !string.IsNullOrWhiteSpace(smtp.Username);
        var hasPassword = !string.IsNullOrEmpty(smtp.Password);
        var requireTls = !development || authenticate;
        if (string.IsNullOrWhiteSpace(host) || port is < 1 or > 65535 ||
            !MailAddress.TryCreate(from, out var sender) || (requireTls && !enableSsl) ||
            authenticate != hasPassword)
            throw new IdentityUnavailableException("email_unavailable");

        var action = purpose == CodePurpose.VerifyEmail ? "xác thực email" : "đặt lại mật khẩu";
        using var message = new MailMessage
        {
            From = sender,
            Subject = $"Mã {action} CampusMate",
            SubjectEncoding = Encoding.UTF8,
            Body = $"Mã {action} của bạn là {code}. Mã có hiệu lực trong 10 phút và chỉ dùng một lần.\n\n" +
                   "Nếu bạn không yêu cầu mã này, hãy bỏ qua thư. Vui lòng giữ kín mã của bạn.",
            BodyEncoding = Encoding.UTF8
        };
        message.To.Add(new MailAddress(email));
        using var client = new SmtpClient(host, port) { EnableSsl = enableSsl };
        if (authenticate)
            client.Credentials = new NetworkCredential(smtp.Username, smtp.Password);

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(10));
        try
        {
            await client.SendMailAsync(message, timeout.Token);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new IdentityUnavailableException("email_unavailable");
        }
        catch (SmtpException)
        {
            // SMTP diagnostic messages can include the recipient address.
            throw new IdentityUnavailableException("email_unavailable");
        }
    }
}
