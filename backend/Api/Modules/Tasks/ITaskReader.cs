namespace CampusMate.Api.Modules.Tasks;

/// <summary>Read-only access to Tasks for the authenticated account.</summary>
public interface ITaskReader
{
    /// <summary>Returns incomplete tasks with a due date in the inclusive local date range.</summary>
    Task<IReadOnlyList<TaskDeadline>> GetPendingDeadlinesAsync(
        DateOnly from, DateOnly to, TimeZoneInfo timeZone, CancellationToken cancellationToken);
}

public sealed record TaskDeadline(Guid TaskId, string Title, DateTimeOffset DueAt);
