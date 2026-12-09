namespace CampusMate.Api.Modules.Focus;

public class FocusService : IFocusService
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

    public Task<IReadOnlyList<FocusRewardResponse>> GetRewardsAsync(Guid userId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<FocusRewardResponse> CreateRewardAsync(Guid userId, SaveFocusRewardRequest request, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<FocusRewardResponse?> UpdateRewardAsync(Guid userId, Guid rewardId, SaveFocusRewardRequest request, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<bool> DeleteRewardAsync(Guid userId, Guid rewardId, CancellationToken ct) =>
        throw new NotImplementedException();

    public Task<ClaimRewardResult> ClaimRewardAsync(Guid userId, Guid rewardId, CancellationToken ct) =>
        throw new NotImplementedException();
}
