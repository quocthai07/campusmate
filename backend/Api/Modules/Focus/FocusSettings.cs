using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Focus;

public class FocusSettings : IUserOwned
{
    public const int MinFocusMinutes = 5;
    public const int MaxFocusMinutes = 120;
    public const int MinPointsPerSession = 1;
    public const int MaxPointsPerSession = 100;

    public Guid UserId { get; private set; }
    public int FocusMinutes { get; private set; }
    public int PointsPerSession { get; private set; }

    private FocusSettings() { }

    public static FocusSettings CreateDefault(Guid userId) => new()
    {
        UserId = userId,
        FocusMinutes = 25,
        PointsPerSession = 5
    };

    public void Change(int focusMinutes, int pointsPerSession)
    {
        EnsureValid(focusMinutes, pointsPerSession);
        FocusMinutes = focusMinutes;
        PointsPerSession = pointsPerSession;
    }

    internal static void EnsureValid(int focusMinutes, int pointsPerSession)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(focusMinutes, MinFocusMinutes);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(focusMinutes, MaxFocusMinutes);
        ArgumentOutOfRangeException.ThrowIfLessThan(pointsPerSession, MinPointsPerSession);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(pointsPerSession, MaxPointsPerSession);
    }
}
