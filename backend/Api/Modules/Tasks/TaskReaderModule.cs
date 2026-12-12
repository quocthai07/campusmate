using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Tasks;

public static class TaskReaderModule
{
    public static IServiceCollection AddTaskReader(this IServiceCollection services) =>
        services.AddScoped<ITaskReader, TaskDeadlineReader>();
}

internal sealed class TaskDeadlineReader(AppDbContext db) : ITaskReader
{
    public async Task<IReadOnlyList<TaskDeadline>> GetPendingDeadlinesAsync(
        DateOnly from, DateOnly to, TimeZoneInfo timeZone, CancellationToken cancellationToken)
    {
        var tasks = await db.Set<TaskItem>().AsNoTracking()
            .Where(task => task.CompletedAt == null && task.DueDate >= from && task.DueDate <= to)
            .ToArrayAsync(cancellationToken);

        return tasks.Select(task => new TaskDeadline(task.Id, task.Title, task.GetDueAt(timeZone)!.Value)).ToArray();
    }
}
