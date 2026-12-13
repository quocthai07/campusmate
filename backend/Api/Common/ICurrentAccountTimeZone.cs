namespace CampusMate.Api.Common;

/// <summary>Đọc múi giờ từ hồ sơ của tài khoản đã đăng nhập.</summary>
public interface ICurrentAccountTimeZone
{
    Task<TimeZoneInfo> GetTimeZoneAsync(CancellationToken cancellationToken);
}
