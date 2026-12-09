using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Focus;

public class FocusSession : IUserOwned
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public int Minutes { get; private set; }
    public int Points { get; private set; }
    public DateTimeOffset StartedAt { get; private set; }
    public DateTimeOffset EndedAt { get; private set; }

    private FocusSession() { }

    public static FocusSession Record(Guid id, Guid userId, int minutes, int points, DateTimeOffset startedAt, DateTimeOffset endedAt)
    {
        FocusSettings.EnsureValid(minutes, points);
        if (endedAt - startedAt < TimeSpan.FromMinutes(minutes))
            throw new ArgumentException("The session ended before its full duration.", nameof(endedAt));

        return new FocusSession
        {
            Id = id,
            UserId = userId,
            Minutes = minutes,
            Points = points,
            StartedAt = startedAt.ToUniversalTime(),
            EndedAt = endedAt.ToUniversalTime()
        };
    }
}
