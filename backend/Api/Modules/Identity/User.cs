using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Identity;

public class User
{
    public const string DefaultTimeZoneId = "Asia/Ho_Chi_Minh";

    public Guid Id { get; private set; }
    public string Email { get; private set; } = string.Empty;
    public string? PasswordHash { get; private set; }
    public bool EmailVerified { get; private set; }
    public string? GoogleSubject { get; private set; }
    public int FailedLogins { get; private set; }
    public DateTimeOffset? LockedUntil { get; private set; }
    public Guid IdentityVersion { get; private set; }
    public EmailChallenge? Challenge { get; private set; }
    private readonly List<LoginSession> _sessions = [];
    public IReadOnlyCollection<LoginSession> Sessions => _sessions;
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

        var user = CreateAccount(email, fullName, now);
        user.PasswordHash = passwordHash;
        return user;
    }

    public static User CreateFromGoogle(GoogleAccount account, DateTimeOffset now)
    {
        var user = CreateAccount(account.Email, account.FullName, now);
        user.LinkGoogle(account);
        return user;
    }

    private static User CreateAccount(string email, string fullName, DateTimeOffset now) =>
        new()
        {
            Id = Guid.NewGuid(),
            Email = NormalizeEmail(email),
            FullName = fullName.Trim(),
            TimeZoneId = DefaultTimeZoneId,
            CreatedAt = now.ToUniversalTime()
        };

    public void LinkGoogle(GoogleAccount account)
    {
        if (GoogleSubject is not null && GoogleSubject != account.Subject)
            throw new ConflictException("google_account_conflict", "This email is linked to a different Google account.");
        if (!EmailVerified)
        {
            // QT-30: discard credentials that the address owner has never confirmed.
            PasswordHash = null;
            _sessions.Clear();
            Challenge = null;
            EmailVerified = true;
            FullName = account.FullName;
        }
        GoogleSubject = account.Subject;
        IdentityVersion = Guid.NewGuid();
    }

    public void RecordFailedLogin(DateTimeOffset now)
    {
        FailedLogins++;
        if (FailedLogins >= 5)
        {
            LockedUntil = now.AddMinutes(15);
            FailedLogins = 0;
        }
        IdentityVersion = Guid.NewGuid();
    }

    public void IssueChallenge(CodePurpose purpose, byte[] digest, DateTimeOffset now)
    {
        Challenge = new EmailChallenge(purpose, digest, now);
        IdentityVersion = Guid.NewGuid();
    }

    public bool TryVerifyCode(CodePurpose purpose, byte[] digest, DateTimeOffset now)
    {
        if (Challenge is null || Challenge.Purpose != purpose || !Challenge.IsActive(now))
            return false;

        IdentityVersion = Guid.NewGuid();
        if (!Challenge.TryConsume(digest))
            return false;

        EmailVerified = true;
        Challenge = null;
        return true;
    }

    public void ResetPassword(string passwordHash)
    {
        PasswordHash = passwordHash;
        FailedLogins = 0;
        LockedUntil = null;
        _sessions.Clear();
        IdentityVersion = Guid.NewGuid();
    }

    public LoginSession StartSession(string tokenHash, DateTimeOffset now, DateTimeOffset expiresAt)
    {
        if (!EmailVerified)
            throw new DomainException("email_not_verified", "Verify your email to sign in.");

        FailedLogins = 0;
        LockedUntil = null;
        // A login with an old password must not race a password reset.
        IdentityVersion = Guid.NewGuid();
        _sessions.RemoveAll(session => session.ExpiresAt <= now);
        var session = new LoginSession(tokenHash, expiresAt);
        _sessions.Add(session);
        return session;
    }

    public void SignOut(LoginSession session) => _sessions.Remove(session);

    /// <summary>Email không phân biệt hoa thường (QT-21): luôn lưu và so sánh ở dạng này.</summary>
    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
