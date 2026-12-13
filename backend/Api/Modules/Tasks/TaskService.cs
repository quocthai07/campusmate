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
    TimeProvider timeProvider,
    ICurrentAccountTimeZone accountTimeZone) : ITaskReader
{
    // Chưa có cách đổi múi giờ tài khoản và Tasks không đọc bảng User (R-03), nên dùng múi giờ mặc định (R-26).
    private static readonly TimeZoneInfo AccountTimeZone = LoadAccountTimeZone();

    private IQueryable<TaskItem> Tasks => db.Set<TaskItem>();

    public async Task<TaskResponse> CreateAsync(CreateTaskRequest request, CancellationToken cancellationToken)
    {
        await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);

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

        return rows.ConvertAll(ToResponse);
    }

    public async Task<TaskResponse> UpdateAsync(Guid taskId, UpdateTaskRequest request, CancellationToken cancellationToken)
    {
        var task = await FindForUpdateAsync(taskId, cancellationToken);
        if (request.SubjectId != task.SubjectId)
            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);

        task.UpdateDetails(request.Title!, request.Description, request.GetPriority());
        task.AssignToSubject(request.SubjectId);
        task.Plan(request.PlannedDate);
        task.ChangeDeadline(request.DueDate, request.DueTime);

        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(task);
    }

    public async Task DeleteAsync(Guid taskId, CancellationToken cancellationToken)
    {
        // Query filter của AppDbContext vẫn áp dụng cho ExecuteDelete, nên không xóa được việc của người khác.
        var deleted = await Tasks.Where(row => row.Id == taskId).ExecuteDeleteAsync(cancellationToken);
        if (deleted == 0)
            throw TaskNotFound();
    }

    public async Task<TaskResponse> SetProgressAsync(Guid taskId, int progressPercent, CancellationToken cancellationToken)
    {
        var task = await FindForUpdateAsync(taskId, cancellationToken);
        // QT-09: chọn 100% không tự chuyển sang Hoàn thành; ứng dụng hỏi rồi gọi /complete.
        task.SetProgress(progressPercent);
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(task);
    }

    public async Task<IReadOnlyList<SubjectProgressResponse>> GetProgressBySubjectAsync(CancellationToken cancellationToken)
    {
        // QT-12: chỉ tính bài tập (việc có gắn môn); môn chưa có bài tập không xuất hiện.
        var rows = await Tasks.AsNoTracking()
            .Where(row => row.SubjectId != null)
            .GroupBy(row => row.SubjectId!.Value)
            .Select(group => new
            {
                SubjectId = group.Key,
                Total = group.Count(),
                Completed = group.Count(row => row.CompletedAt != null)
            })
            .OrderBy(row => row.SubjectId)
            .ToListAsync(cancellationToken);

        return rows.ConvertAll(row => new SubjectProgressResponse(
            row.SubjectId, row.Total, row.Completed, TaskQueries.CompletionPercent(row.Completed, row.Total)));
    }

    public async Task<IReadOnlyList<TaskDeadline>> GetOpenDeadlinesAsync(DateOnly from, DateOnly to, CancellationToken cancellationToken)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(to, from);
        var timeZone = await accountTimeZone.GetTimeZoneAsync(cancellationToken);

        var rows = await Tasks.AsNoTracking()
            .Where(row => row.CompletedAt == null && row.DueDate != null && row.DueDate >= from && row.DueDate <= to)
            .ToListAsync(cancellationToken);

        return rows.Select(row => (row.CreatedAt, Deadline: new TaskDeadline(
                row.Id,
                row.Title,
                row.SubjectId,
                row.DueDate!.Value,
                row.DueTime,
                row.GetDueAt(timeZone)!.Value.ToUniversalTime())))
            .OrderBy(row => row.Deadline.DueAt)
            .ThenBy(row => row.CreatedAt)
            .Select(row => row.Deadline)
            .ToArray();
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

    private async Task EnsureSubjectExistsAsync(Guid? subjectId, CancellationToken cancellationToken)
    {
        if (subjectId is { } id && !await subjects.SubjectExistsAsync(id, cancellationToken))
            throw new NotFoundException("subject_not_found", "Subject not found.");
    }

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
