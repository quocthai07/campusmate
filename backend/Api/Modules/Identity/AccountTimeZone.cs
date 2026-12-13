using CampusMate.Api.Common;
using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Identity;

internal sealed class AccountTimeZone(AppDbContext db, ICurrentUser currentUser) : ICurrentAccountTimeZone
{
    private static readonly TimeZoneInfo DefaultTimeZone =
        TimeZoneInfo.TryFindSystemTimeZoneById(User.DefaultTimeZoneId, out var defaultTimeZone)
            ? defaultTimeZone
            : TimeZoneInfo.CreateCustomTimeZone(User.DefaultTimeZoneId, TimeSpan.FromHours(7), User.DefaultTimeZoneId, "ICT");

    private TimeZoneInfo? _timeZone;

    public async Task<TimeZoneInfo> GetTimeZoneAsync(CancellationToken cancellationToken)
    {
        if (_timeZone is not null)
            return _timeZone;

        var userId = currentUser.RequiredId;
        var timeZoneId = await db.Set<User>()
            .Where(user => user.Id == userId)
            .Select(user => user.TimeZoneId)
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("account_not_found", "Account not found.");

        return _timeZone = TimeZoneInfo.TryFindSystemTimeZoneById(timeZoneId, out var timeZone)
            ? timeZone
            : DefaultTimeZone;
    }
}
