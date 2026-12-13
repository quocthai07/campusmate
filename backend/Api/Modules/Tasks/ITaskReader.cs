namespace CampusMate.Api.Modules.Tasks;

/// <summary>Phần của Tasks cho module khác gọi (R-03). Chỉ đọc dữ liệu của tài khoản đang đăng nhập.</summary>
public interface ITaskReader
{
    /// <summary>
    /// Công việc chưa hoàn thành có hạn chót nằm trong khoảng ngày [from, to], tính cả hai đầu,
    /// sắp theo thời điểm đến hạn. Reminders dùng để tính danh sách nhắc (R-28).
    /// </summary>
    Task<IReadOnlyList<TaskDeadline>> GetOpenDeadlinesAsync(DateOnly from, DateOnly to, CancellationToken cancellationToken);
}

/// <param name="DueAt">
/// Thời điểm đến hạn theo UTC (QT-26), đã đổi theo múi giờ tài khoản; hạn chót không có giờ tính là 23:59 (R-25).
/// </param>
public sealed record TaskDeadline(
    Guid TaskId,
    string Title,
    Guid? SubjectId,
    DateOnly DueDate,
    TimeOnly? DueTime,
    DateTimeOffset DueAt);
