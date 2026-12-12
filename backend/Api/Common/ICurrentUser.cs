namespace CampusMate.Api.Common;

/// <summary>Người dùng của request hiện tại. UserId chỉ được lấy từ đây (R-30).</summary>
public interface ICurrentUser
{
    /// <summary>Id lấy từ token; null khi request chưa đăng nhập.</summary>
    Guid? Id { get; }

    /// <summary>Id của người đã đăng nhập. Chỉ dùng trong endpoint đã yêu cầu đăng nhập.</summary>
    Guid RequiredId { get; }

    /// <summary>Múi giờ trong hồ sơ của tài khoản đã đăng nhập.</summary>
    Task<TimeZoneInfo> GetTimeZoneAsync(CancellationToken cancellationToken);
}
