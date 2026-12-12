namespace CampusMate.Api.Modules.Identity;

public sealed class LoginSession
{
    public Guid Id { get; private set; }
    public string RefreshTokenHash { get; private set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; private set; }

    private LoginSession() { }

    internal LoginSession(string tokenHash, DateTimeOffset expiresAt)
    {
        Id = Guid.NewGuid();
        RefreshTokenHash = tokenHash;
        ExpiresAt = expiresAt;
    }

    public void Rotate(string tokenHash) => RefreshTokenHash = tokenHash;
}
