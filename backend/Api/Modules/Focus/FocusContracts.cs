using System.Text.Json.Serialization;

namespace CampusMate.Api.Modules.Focus;

public static class FocusErrorCodes
{
    public const string Required = "required";
    public const string TooLong = "too_long";
    public const string TooShort = "too_short";
    public const string OutOfRange = "out_of_range";
}

public sealed record FocusSettingsResponse(int FocusMinutes, int PointsPerSession);

public sealed record UpdateFocusSettingsRequest(int FocusMinutes, int PointsPerSession)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (FocusMinutes is < FocusSettings.MinFocusMinutes or > FocusSettings.MaxFocusMinutes)
            errors["focusMinutes"] = [FocusErrorCodes.OutOfRange];
        if (PointsPerSession is < FocusSettings.MinPointsPerSession or > FocusSettings.MaxPointsPerSession)
            errors["pointsPerSession"] = [FocusErrorCodes.OutOfRange];
        return errors;
    }
}

public sealed record RecordFocusSessionRequest(Guid Id, int Minutes, int Points, DateTimeOffset StartedAt, DateTimeOffset EndedAt)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (Id == Guid.Empty)
            errors["id"] = [FocusErrorCodes.Required];
        if (Minutes is < FocusSettings.MinFocusMinutes or > FocusSettings.MaxFocusMinutes)
            errors["minutes"] = [FocusErrorCodes.OutOfRange];
        else if (EndedAt - StartedAt < TimeSpan.FromMinutes(Minutes))
            errors["endedAt"] = [FocusErrorCodes.TooShort];
        if (Points is < FocusSettings.MinPointsPerSession or > FocusSettings.MaxPointsPerSession)
            errors["points"] = [FocusErrorCodes.OutOfRange];
        return errors;
    }
}

public sealed record FocusSessionResponse(Guid Id, int Minutes, int Points, DateTimeOffset StartedAt, DateTimeOffset EndedAt);

public sealed record RecordFocusSessionResponse(FocusSessionResponse Session, FocusPointsResponse Points, IReadOnlyList<RewardResponse> UnlockedRewards);

public sealed record FocusPointsResponse(int TotalPoints, RewardResponse? NextReward);

public sealed record SaveRewardRequest(string Name, int RequiredPoints)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(Name))
            errors["name"] = [FocusErrorCodes.Required];
        else if (Name.Trim().Length > Reward.NameMaxLength)
            errors["name"] = [FocusErrorCodes.TooLong];
        if (RequiredPoints <= 0)
            errors["requiredPoints"] = [FocusErrorCodes.OutOfRange];
        return errors;
    }
}

public sealed record RewardResponse(Guid Id, string Name, int RequiredPoints, RewardStatus Status, int MissingPoints, DateTimeOffset? ClaimedAt);

[JsonConverter(typeof(JsonStringEnumConverter<RewardStatus>))]
public enum RewardStatus
{
    Locked,
    Unlocked,
    Claimed
}
