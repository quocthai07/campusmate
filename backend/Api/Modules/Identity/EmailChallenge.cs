using System.Security.Cryptography;

namespace CampusMate.Api.Modules.Identity;

public sealed class EmailChallenge
{
    public CodePurpose Purpose { get; private set; }
    public byte[] Digest { get; private set; } = [];
    public DateTimeOffset SentAt { get; private set; }
    public int Attempts { get; private set; }

    private EmailChallenge() { }

    internal EmailChallenge(CodePurpose purpose, byte[] digest, DateTimeOffset sentAt)
    {
        Purpose = purpose;
        Digest = digest;
        SentAt = sentAt;
    }

    public bool CanResend(DateTimeOffset now) => now >= SentAt.AddMinutes(1);

    public bool IsActive(DateTimeOffset now) => Attempts < 5 && now < SentAt.AddMinutes(10);

    internal bool TryConsume(byte[] digest)
    {
        Attempts++;
        return CryptographicOperations.FixedTimeEquals(Digest, digest);
    }
}
