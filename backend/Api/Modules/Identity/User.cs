using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Identity;

public class User
{
    public const string DefaultTimeZoneId = "Asia/Ho_Chi_Minh";

    public Guid Id { get; private set; }
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string TimeZoneId { get; private set; } = DefaultTimeZoneId;
    public DateTimeOffset CreatedAt { get; private set; }

    private User() { }

    public static User Create(string email, string passwordHash, string fullName, DateTimeOffset now)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new DomainException("email_required", "Email is required.");
        if (string.IsNullOrWhiteSpace(passwordHash))
            throw new DomainException("password_required", "Password hash is required.");
        if (string.IsNullOrWhiteSpace(fullName))
            throw new DomainException("full_name_required", "Full name is required.");

        return new User
        {
            Id = Guid.NewGuid(),
            Email = NormalizeEmail(email),
            PasswordHash = passwordHash,
            FullName = fullName.Trim(),
            TimeZoneId = DefaultTimeZoneId,
            CreatedAt = now.ToUniversalTime()
        };
    }

    /// <summary>Email không phân biệt hoa thường (QT-21): luôn lưu và so sánh ở dạng này.</summary>
    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
