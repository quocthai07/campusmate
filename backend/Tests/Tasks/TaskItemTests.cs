using CampusMate.Api.Common;
using CampusMate.Api.Modules.Tasks;
using Xunit;

namespace CampusMate.Tests.Tasks;

public sealed class TaskItemTests
{
    private static readonly Guid UserId = Guid.NewGuid();
    private static readonly DateTimeOffset Now = new(2026, 12, 11, 10, 0, 0, TimeSpan.Zero);
    private static readonly DateOnly Today = new(2026, 12, 11);
    private static readonly DateOnly Tomorrow = Today.AddDays(1);

    [Fact]
    public void DueTimeWithoutDueDateIsRejected()
    {
        var task = TaskItem.Create(UserId, "Báo cáo", Now);

        var error = Assert.Throws<DomainException>(() => task.ChangeDeadline(null, new TimeOnly(9, 0)));

        Assert.Equal("due_time_requires_due_date", error.Code);
        Assert.Null(task.DueTime);
    }

    [Fact]
    public void CompletingTwiceKeepsTheFirstCompletionTime()
    {
        var task = TaskItem.Create(UserId, "Báo cáo", Now);

        task.Complete(Now);
        task.Complete(Now.AddHours(3));

        Assert.Equal(Now, task.CompletedAt);
        Assert.Equal(TaskItemStatus.Completed, task.Status);
    }

    [Fact]
    public void DayFilterIncludesPlannedTasksAndUnplannedTasksDueThatDay()
    {
        var plannedToday = Task("Dự định hôm nay", planned: Today);
        var dueTodayWithoutPlan = Task("Đến hạn hôm nay, chưa xếp ngày", due: Today);
        var plannedTomorrowDueToday = Task("Dự định ngày mai, đến hạn hôm nay", planned: Tomorrow, due: Today);
        var plannedTomorrow = Task("Dự định ngày mai", planned: Tomorrow);
        var undated = Task("Chưa có ngày");
        var all = new[] { plannedToday, dueTodayWithoutPlan, plannedTomorrowDueToday, plannedTomorrow, undated };

        var today = all.AsQueryable().Where(TaskQueries.ForDay(Today)).ToList();
        var tomorrow = all.AsQueryable().Where(TaskQueries.ForDay(Tomorrow)).ToList();

        Assert.Equal(new[] { plannedToday, dueTodayWithoutPlan }, today);
        // NT-21: việc dự định ngày mai nằm ở danh sách ngày mai, không nằm ở hôm nay.
        Assert.Equal(new[] { plannedTomorrowDueToday, plannedTomorrow }, tomorrow);
    }

    [Theory]
    [InlineData(TaskItemStatus.NotStarted)]
    [InlineData(TaskItemStatus.InProgress)]
    [InlineData(TaskItemStatus.Completed)]
    public void StatusFilterMatchesTheDerivedStatus(TaskItemStatus status)
    {
        var notStarted = Task("Chưa làm");
        var inProgress = Task("Đang làm");
        inProgress.SetProgress(50);
        var completed = Task("Hoàn thành");
        completed.SetProgress(50);
        completed.Complete(Now);
        var all = new[] { notStarted, inProgress, completed };

        var filtered = all.AsQueryable().Where(TaskQueries.WithStatus(status)).ToList();

        Assert.Equal(all.Where(task => task.Status == status), filtered);
    }

    private static TaskItem Task(string title, DateOnly? planned = null, DateOnly? due = null)
    {
        var task = TaskItem.Create(UserId, title, Now);
        task.Plan(planned);
        task.ChangeDeadline(due, null);
        return task;
    }
}
