using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace CampusMate.Api.Modules.Focus;

public sealed record FocusSettingsResponse(int FocusMinutes, int PointsPerSession);

public sealed record UpdateFocusSettingsRequest(int FocusMinutes, int PointsPerSession);

public sealed record RecordFocusSessionRequest(Guid Id, int Minutes, int Points, DateTimeOffset StartedAt, DateTimeOffset EndedAt);

public sealed record FocusSessionResponse(Guid Id, int Minutes, int Points, DateTimeOffset StartedAt, DateTimeOffset EndedAt);

public sealed record RecordFocusSessionResponse(FocusSessionResponse Session, FocusPointsResponse Points, IReadOnlyList<RewardResponse> UnlockedRewards);

public sealed record FocusPointsResponse(int TotalPoints, RewardResponse? NextReward);

public sealed record SaveRewardRequest([Required, MaxLength(Reward.NameMaxLength)] string Name, int RequiredPoints);

public sealed record RewardResponse(Guid Id, string Name, int RequiredPoints, RewardStatus Status, int MissingPoints, DateTimeOffset? ClaimedAt);

[JsonConverter(typeof(JsonStringEnumConverter<RewardStatus>))]
public enum RewardStatus
{
    Locked,
    Unlocked,
    Claimed
}
