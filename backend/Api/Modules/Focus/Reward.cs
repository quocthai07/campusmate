using System.ComponentModel.DataAnnotations;
using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Focus;

public class Reward : IUserOwned
{
    public const int NameMaxLength = 200;

    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public int RequiredPoints { get; private set; }
    public DateTimeOffset? ClaimedAt { get; private set; }

    private Reward() { }

    public static Reward Create(Guid userId, string name, int requiredPoints)
    {
        var reward = new Reward { Id = Guid.NewGuid(), UserId = userId };
        reward.Edit(name, requiredPoints);
        return reward;
    }

    public void Edit(string name, int requiredPoints)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(requiredPoints);
        if (ClaimedAt is not null && requiredPoints != RequiredPoints)
            throw new ValidationException("Mốc đã tự thưởng nên không đổi được số điểm cần đạt.");
        Name = name.Trim();
        RequiredPoints = requiredPoints;
    }

    public bool IsUnlocked(int totalPoints) => totalPoints >= RequiredPoints;

    public void Claim(int totalPoints, DateTimeOffset now)
    {
        if (ClaimedAt is not null)
            return;
        if (!IsUnlocked(totalPoints))
            throw new ValidationException($"Chưa đủ điểm để tự thưởng, còn thiếu {RequiredPoints - totalPoints} điểm.");
        ClaimedAt = now.ToUniversalTime();
    }
}
