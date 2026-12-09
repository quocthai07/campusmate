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
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        ArgumentException.ThrowIfNullOrWhiteSpace(passwordHash);
        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);

        return new User
        {
            Id = Guid.NewGuid(),
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            FullName = fullName.Trim(),
            TimeZoneId = DefaultTimeZoneId,
            CreatedAt = now.ToUniversalTime()
        };
    }
}
