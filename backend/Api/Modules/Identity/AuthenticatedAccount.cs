using CampusMate.Api.Common;
using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Identity;

internal sealed class AuthenticatedAccount(AppDbContext db, CurrentUser currentUser) : ICurrentUser
{
    public Guid? Id => currentUser.Id;

    public Guid RequiredId => currentUser.RequiredId;

    public async Task<TimeZoneInfo> GetTimeZoneAsync(CancellationToken cancellationToken)
    {
        var userId = RequiredId;
        var timeZoneId = await db.Set<User>()
            .Where(user => user.Id == userId)
            .Select(user => user.TimeZoneId)
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("account_not_found", "Account not found.");

        return TimeZoneInfo.TryFindSystemTimeZoneById(timeZoneId, out var timeZone)
            ? timeZone
            : TimeZoneInfo.FindSystemTimeZoneById(User.DefaultTimeZoneId);
    }
}
