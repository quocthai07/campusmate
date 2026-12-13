using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Tasks;

public class TaskItem : IUserOwned
{
    private static readonly TimeOnly EndOfDay = new(23, 59);

    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public Guid? SubjectId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public TaskPriority Priority { get; private set; }
    public DateOnly? PlannedDate { get; private set; }
    public DateOnly? DueDate { get; private set; }
    public TimeOnly? DueTime { get; private set; }
    public int ProgressPercent { get; private set; }
    public DateTimeOffset? CompletedAt { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    public TaskItemStatus Status =>
        CompletedAt is not null ? TaskItemStatus.Completed
        : ProgressPercent > 0 ? TaskItemStatus.InProgress
        : TaskItemStatus.NotStarted;

    private TaskItem() { }

    public static TaskItem Create(Guid userId, string title, DateTimeOffset now)
    {
        var task = new TaskItem
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            CreatedAt = now.ToUniversalTime()
        };
        task.UpdateDetails(title, null, TaskPriority.Medium);
        return task;
    }

    public void UpdateDetails(string title, string? description, TaskPriority priority)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new DomainException("title_required", "Title is required.");
        if (!Enum.IsDefined(priority))
            throw new DomainException("invalid_priority", "Priority is not a valid value.");

        Title = title.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Priority = priority;
    }

    public void AssignToSubject(Guid? subjectId) => SubjectId = subjectId;

    public void Plan(DateOnly? plannedDate) => PlannedDate = plannedDate;

    public void ChangeDeadline(DateOnly? dueDate, TimeOnly? dueTime)
    {
        if (dueTime is not null && dueDate is null)
            throw new DomainException("due_time_requires_due_date", "A due time requires a due date.");

        DueDate = dueDate;
        DueTime = dueTime;
    }

    public void SetProgress(int percent)
    {
        if (percent is < 0 or > 100)
            throw new DomainException("invalid_progress", "Progress must be between 0 and 100.");
        ProgressPercent = percent;
    }

    public void Complete(DateTimeOffset now) => CompletedAt ??= now.ToUniversalTime();

    public void Reopen() => CompletedAt = null;

    public DateTimeOffset? GetDueAt(TimeZoneInfo timeZone)
    {
        ArgumentNullException.ThrowIfNull(timeZone);
        if (DueDate is null)
            return null;

        var local = DueDate.Value.ToDateTime(DueTime ?? EndOfDay);
        return new DateTimeOffset(local, timeZone.GetUtcOffset(local));
    }

    public bool IsOverdue(DateTimeOffset now, TimeZoneInfo timeZone) =>
        CompletedAt is null && GetDueAt(timeZone) is { } dueAt && now > dueAt;
}
