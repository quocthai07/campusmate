using System.Linq.Expressions;

namespace CampusMate.Api.Modules.Tasks;

/// <summary>Điều kiện lọc dùng được cả trong truy vấn EF Core lẫn trong test.</summary>
public static class TaskQueries
{
    /// <summary>
    /// QT-27: việc của một ngày gồm việc có ngày dự định là ngày đó,
    /// và việc không có ngày dự định nhưng hạn chót rơi vào ngày đó.
    /// </summary>
    public static Expression<Func<TaskItem, bool>> ForDay(DateOnly day) =>
        task => task.PlannedDate == day || (task.PlannedDate == null && task.DueDate == day);

    /// <summary>QT-06: trạng thái không lưu thành cột (R-09), nên lọc theo các cột suy ra nó.</summary>
    public static Expression<Func<TaskItem, bool>> WithStatus(TaskItemStatus status) => status switch
    {
        TaskItemStatus.Completed => task => task.CompletedAt != null,
        TaskItemStatus.InProgress => task => task.CompletedAt == null && task.ProgressPercent > 0,
        _ => task => task.CompletedAt == null && task.ProgressPercent == 0
    };

    /// <summary>QT-12: tỉ lệ hoàn thành = số đã xong ÷ tổng số × 100, làm tròn đến số nguyên (2/3 = 67%).</summary>
    public static int CompletionPercent(int completed, int total) =>
        total <= 0 ? 0 : (int)Math.Round(completed * 100.0 / total, MidpointRounding.AwayFromZero);
}
