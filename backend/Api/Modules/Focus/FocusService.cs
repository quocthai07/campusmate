using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Focus;

public class FocusService(AppDbContext db, TimeProvider time)
{
    public async Task<FocusSettingsResponse> GetSettingsAsync(Guid userId, CancellationToken ct)
    {
        var settings = await db.Set<FocusSettings>().AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId, ct)
            ?? FocusSettings.CreateDefault(userId);
        return ToResponse(settings);
    }

    public async Task<FocusSettingsResponse> UpdateSettingsAsync(Guid userId, UpdateFocusSettingsRequest request, CancellationToken ct)
    {
        var settings = await db.Set<FocusSettings>().FirstOrDefaultAsync(x => x.UserId == userId, ct);
        if (settings is null)
            db.Add(settings = FocusSettings.CreateDefault(userId));

        settings.Change(request.FocusMinutes, request.PointsPerSession);
        await db.SaveChangesAsync(ct);
        return ToResponse(settings);
    }

    public async Task<RecordFocusSessionResponse> RecordSessionAsync(Guid userId, RecordFocusSessionRequest request, CancellationToken ct)
    {
        var session = await FindSessionAsync(userId, request.Id, ct);
        if (session is null)
        {
            session = FocusSession.Record(request.Id, userId, request.Minutes, request.Points, request.StartedAt, request.EndedAt);
            db.Add(session);
            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException)
            {
                db.ChangeTracker.Clear();
                session = await FindSessionAsync(userId, request.Id, ct);
                if (session is null)
                    throw;
            }
        }

        var total = await GetTotalPointsAsync(userId, ct);
        var totalBefore = total - session.Points;
        var unlocked = await db.Set<Reward>().AsNoTracking()
            .Where(x => x.UserId == userId && x.ClaimedAt == null && x.RequiredPoints > totalBefore && x.RequiredPoints <= total)
            .OrderBy(x => x.RequiredPoints)
            .ToListAsync(ct);

        return new RecordFocusSessionResponse(
            ToResponse(session),
            await BuildPointsAsync(userId, total, ct),
            unlocked.Select(x => ToResponse(x, total)).ToList());
    }

    public async Task<IReadOnlyList<FocusSessionResponse>> GetSessionsAsync(Guid userId, CancellationToken ct) =>
        await db.Set<FocusSession>()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.StartedAt)
            .Select(x => new FocusSessionResponse(x.Id, x.Minutes, x.Points, x.StartedAt, x.EndedAt))
            .ToListAsync(ct);

    public async Task<FocusPointsResponse> GetPointsAsync(Guid userId, CancellationToken ct) =>
        await BuildPointsAsync(userId, await GetTotalPointsAsync(userId, ct), ct);

    public async Task<IReadOnlyList<RewardResponse>> GetRewardsAsync(Guid userId, CancellationToken ct)
    {
        var total = await GetTotalPointsAsync(userId, ct);
        var rewards = await db.Set<Reward>().AsNoTracking()
            .Where(x => x.UserId == userId)
            .OrderBy(x => x.RequiredPoints)
            .ToListAsync(ct);
        return rewards.Select(x => ToResponse(x, total)).ToList();
    }

    public async Task<RewardResponse> CreateRewardAsync(Guid userId, SaveRewardRequest request, CancellationToken ct)
    {
        var reward = Reward.Create(userId, request.Name, request.RequiredPoints);
        db.Add(reward);
        await db.SaveChangesAsync(ct);
        return ToResponse(reward, await GetTotalPointsAsync(userId, ct));
    }

    public async Task<RewardResponse?> UpdateRewardAsync(Guid userId, Guid rewardId, SaveRewardRequest request, CancellationToken ct)
    {
        var reward = await FindRewardAsync(userId, rewardId, ct);
        if (reward is null)
            return null;

        reward.Edit(request.Name, request.RequiredPoints);
        await db.SaveChangesAsync(ct);
        return ToResponse(reward, await GetTotalPointsAsync(userId, ct));
    }

    public async Task<bool> DeleteRewardAsync(Guid userId, Guid rewardId, CancellationToken ct)
    {
        var reward = await FindRewardAsync(userId, rewardId, ct);
        if (reward is null)
            return false;

        db.Remove(reward);
        await db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<RewardResponse?> ClaimRewardAsync(Guid userId, Guid rewardId, CancellationToken ct)
    {
        var reward = await FindRewardAsync(userId, rewardId, ct);
        if (reward is null)
            return null;

        var total = await GetTotalPointsAsync(userId, ct);
        reward.Claim(total, time.GetUtcNow());
        await db.SaveChangesAsync(ct);
        return ToResponse(reward, total);
    }

    private Task<int> GetTotalPointsAsync(Guid userId, CancellationToken ct) =>
        db.Set<FocusSession>().Where(x => x.UserId == userId).SumAsync(x => x.Points, ct);

    private Task<FocusSession?> FindSessionAsync(Guid userId, Guid sessionId, CancellationToken ct) =>
        db.Set<FocusSession>().AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId && x.Id == sessionId, ct);

    private Task<Reward?> FindRewardAsync(Guid userId, Guid rewardId, CancellationToken ct) =>
        db.Set<Reward>().FirstOrDefaultAsync(x => x.UserId == userId && x.Id == rewardId, ct);

    private async Task<FocusPointsResponse> BuildPointsAsync(Guid userId, int total, CancellationToken ct)
    {
        var next = await db.Set<Reward>().AsNoTracking()
            .Where(x => x.UserId == userId && x.ClaimedAt == null && x.RequiredPoints > total)
            .OrderBy(x => x.RequiredPoints)
            .FirstOrDefaultAsync(ct);
        return new FocusPointsResponse(total, next is null ? null : ToResponse(next, total));
    }

    private static FocusSettingsResponse ToResponse(FocusSettings x) =>
        new(x.FocusMinutes, x.PointsPerSession);

    private static FocusSessionResponse ToResponse(FocusSession x) =>
        new(x.Id, x.Minutes, x.Points, x.StartedAt, x.EndedAt);

    private static RewardResponse ToResponse(Reward x, int totalPoints) => new(
        x.Id,
        x.Name,
        x.RequiredPoints,
        x.ClaimedAt is not null ? RewardStatus.Claimed : x.IsUnlocked(totalPoints) ? RewardStatus.Unlocked : RewardStatus.Locked,
        Math.Max(0, x.RequiredPoints - totalPoints),
        x.ClaimedAt);
}
