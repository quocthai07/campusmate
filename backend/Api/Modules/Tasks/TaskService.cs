using CampusMate.Api.Common;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Tasks;

public sealed class TaskService(
    AppDbContext db,
    ICurrentUser currentUser,
    ISubjectReader subjects,
    TimeProvider timeProvider)
{
    // Chưa có cách đổi múi giờ tài khoản và Tasks không đọc bảng User (R-03), nên dùng múi giờ mặc định (R-26).
    private static readonly TimeZoneInfo AccountTimeZone = LoadAccountTimeZone();

    private IQueryable<TaskItem> Tasks => db.Set<TaskItem>();

    public async Task<TaskResponse> CreateAsync(CreateTaskRequest request, CancellationToken cancellationToken)
    {
        if (request.SubjectId is { } subjectId && !await subjects.SubjectExistsAsync(subjectId, cancellationToken))
            throw new NotFoundException("subject_not_found", "Subject not found.");

        var task = TaskItem.Create(currentUser.RequiredId, request.Title!, timeProvider.GetUtcNow());
        task.UpdateDetails(request.Title!, request.Description, request.GetPriority());
        task.AssignToSubject(request.SubjectId);
        task.Plan(request.PlannedDate);
        task.ChangeDeadline(request.DueDate, request.DueTime);

        db.Add(task);
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(task);
    }

    public async Task<TaskResponse> GetAsync(Guid taskId, CancellationToken cancellationToken)
    {
        var task = await Tasks.AsNoTracking().SingleOrDefaultAsync(row => row.Id == taskId, cancellationToken)
                   ?? throw TaskNotFound();
        return ToResponse(task);
    }

    public async Task<IReadOnlyList<TaskResponse>> ListAsync(TaskListQuery query, CancellationToken cancellationToken)
    {
        var tasks = Tasks.AsNoTracking();

        if (query.Date is { } day)
            tasks = tasks.Where(TaskQueries.ForDay(day));
        if (query.Status is { } status)
            tasks = tasks.Where(TaskQueries.WithStatus(status));
        if (query.SubjectId is { } subjectId)
            tasks = tasks.Where(row => row.SubjectId == subjectId);

        var rows = await tasks
            .OrderBy(row => row.DueDate == null)
            .ThenBy(row => row.DueDate)
            .ThenBy(row => row.DueTime)
            .ThenBy(row => row.CreatedAt)
            .ToListAsync(cancellationToken);

        return rows.Select(ToResponse).ToList();
    }

    public async Task<TaskResponse> CompleteAsync(Guid taskId, CancellationToken cancellationToken)
    {
        var task = await FindForUpdateAsync(taskId, cancellationToken);
        task.Complete(timeProvider.GetUtcNow());
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(task);
    }

    public async Task<TaskResponse> ReopenAsync(Guid taskId, CancellationToken cancellationToken)
    {
        var task = await FindForUpdateAsync(taskId, cancellationToken);
        task.Reopen();
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(task);
    }

    private async Task<TaskItem> FindForUpdateAsync(Guid taskId, CancellationToken cancellationToken) =>
        await Tasks.SingleOrDefaultAsync(row => row.Id == taskId, cancellationToken) ?? throw TaskNotFound();

    private static NotFoundException TaskNotFound() => new("task_not_found", "Task not found.");

    private TaskResponse ToResponse(TaskItem task)
    {
        var status = task.Status;
        return new TaskResponse(
            task.Id,
            task.Title,
            task.Description,
            task.Priority,
            task.SubjectId,
            task.PlannedDate,
            task.DueDate,
            task.DueTime,
            // QT-10: công việc Hoàn thành luôn hiện 100%.
            status == TaskItemStatus.Completed ? 100 : task.ProgressPercent,
            status,
            task.IsOverdue(timeProvider.GetUtcNow(), AccountTimeZone),
            task.CompletedAt,
            task.CreatedAt);
    }

    private static TimeZoneInfo LoadAccountTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(User.DefaultTimeZoneId);
        }
        catch (TimeZoneNotFoundException)
        {
            // Container thiếu dữ liệu múi giờ: Việt Nam không dùng giờ mùa hè nên UTC+7 cố định là đủ.
            return TimeZoneInfo.CreateCustomTimeZone(User.DefaultTimeZoneId, TimeSpan.FromHours(7), "Asia/Ho_Chi_Minh", "ICT");
        }
    }
}
