namespace CampusMate.Api.Modules.Focus;

public class FocusService
{
    public Task<FocusSettingsResponse> GetSettingsAsync(Guid userId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<FocusSettingsResponse> UpdateSettingsAsync(Guid userId, UpdateFocusSettingsRequest request, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<FocusSessionResponse> RecordSessionAsync(Guid userId, RecordFocusSessionRequest request, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<IReadOnlyList<FocusSessionResponse>> GetSessionsAsync(Guid userId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<FocusPointsResponse> GetPointsAsync(Guid userId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<IReadOnlyList<RewardResponse>> GetRewardsAsync(Guid userId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<RewardResponse> CreateRewardAsync(Guid userId, SaveRewardRequest request, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<RewardResponse> UpdateRewardAsync(Guid userId, Guid rewardId, SaveRewardRequest request, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task DeleteRewardAsync(Guid userId, Guid rewardId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<RewardResponse> ClaimRewardAsync(Guid userId, Guid rewardId, CancellationToken ct) =>
        throw new NotImplementedException();
}
