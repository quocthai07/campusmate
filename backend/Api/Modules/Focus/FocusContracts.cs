namespace CampusMate.Api.Modules.Focus;

public sealed record FocusSettingsResponse(int FocusMinutes, int PointsPerSession);

public sealed record UpdateFocusSettingsRequest(int FocusMinutes, int PointsPerSession);

public sealed record RecordFocusSessionRequest(Guid Id, int Minutes, int Points, DateTimeOffset StartedAt, DateTimeOffset EndedAt);

public sealed record FocusSessionResponse(Guid Id, int Minutes, int Points, DateTimeOffset StartedAt, DateTimeOffset EndedAt);

public sealed record FocusPointsResponse(int TotalPoints);

public sealed record SaveRewardRequest(string Name, int RequiredPoints);

public sealed record RewardResponse(Guid Id, string Name, int RequiredPoints, DateTimeOffset? ClaimedAt);
