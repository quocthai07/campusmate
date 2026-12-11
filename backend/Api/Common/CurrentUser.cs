using System.Security.Claims;

namespace CampusMate.Api.Common;

public sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    /// <summary>Policy yêu cầu đã đăng nhập và token có UserId hợp lệ.</summary>
    public const string Policy = "CampusMateAccount";

    public Guid? Id => GetId(accessor.HttpContext?.User);

    public Guid RequiredId => Id ?? throw new InvalidOperationException("The current request has no authenticated user.");

    public static Guid? GetId(ClaimsPrincipal? principal)
    {
        var value = principal?.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal?.FindFirstValue("sub");
        return Guid.TryParse(value, out var id) && id != Guid.Empty ? id : null;
    }
}
