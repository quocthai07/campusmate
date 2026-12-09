namespace CampusMate.Api.Modules.Focus;

public record FocusSettingsResponse(int FocusMinutes, int PointsPerSession);

public record UpdateFocusSettingsRequest(int FocusMinutes, int PointsPerSession);

public record RecordFocusSessionRequest(Guid SessionId, DateTimeOffset StartedAt, DateTimeOffset EndedAt);

public record FocusSessionResponse(Guid SessionId, DateTimeOffset StartedAt, DateTimeOffset EndedAt, int PointsEarned);

public record FocusPointsResponse(int TotalPoints);

public record SaveFocusRewardRequest(string Title, int RequiredPoints);

public record FocusRewardResponse(Guid Id, string Title, int RequiredPoints, DateTimeOffset? ClaimedAt);

public enum ClaimRewardStatus
{
    Claimed,
    NotFound,
    NotEnoughPoints
}

public record ClaimRewardResult(ClaimRewardStatus Status, FocusRewardResponse? Reward);
