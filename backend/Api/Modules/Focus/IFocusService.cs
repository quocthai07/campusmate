namespace CampusMate.Api.Modules.Focus;

public interface IFocusService
{
    Task<FocusSettingsResponse> GetSettingsAsync(Guid userId, CancellationToken ct);
    Task<FocusSettingsResponse> UpdateSettingsAsync(Guid userId, UpdateFocusSettingsRequest request, CancellationToken ct);
    Task<FocusSessionResponse> RecordSessionAsync(Guid userId, RecordFocusSessionRequest request, CancellationToken ct);
    Task<IReadOnlyList<FocusSessionResponse>> GetSessionsAsync(Guid userId, CancellationToken ct);
    Task<FocusPointsResponse> GetPointsAsync(Guid userId, CancellationToken ct);
    Task<IReadOnlyList<FocusRewardResponse>> GetRewardsAsync(Guid userId, CancellationToken ct);
    Task<FocusRewardResponse> CreateRewardAsync(Guid userId, SaveFocusRewardRequest request, CancellationToken ct);
    Task<FocusRewardResponse?> UpdateRewardAsync(Guid userId, Guid rewardId, SaveFocusRewardRequest request, CancellationToken ct);
    Task<bool> DeleteRewardAsync(Guid userId, Guid rewardId, CancellationToken ct);
    Task<ClaimRewardResult> ClaimRewardAsync(Guid userId, Guid rewardId, CancellationToken ct);
}
