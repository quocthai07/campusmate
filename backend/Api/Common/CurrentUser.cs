using System.Security.Claims;

namespace CampusMate.Api.Common;

public sealed class CurrentUser(IHttpContextAccessor accessor)
{
    public const string Policy = "CampusMateAccount";

    public Guid? Id => GetId(accessor.HttpContext?.User);

    public static Guid? GetId(ClaimsPrincipal? principal) =>
        Guid.TryParse(principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) && id != Guid.Empty
            ? id : null;
}
