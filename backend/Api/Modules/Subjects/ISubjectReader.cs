namespace CampusMate.Api.Modules.Subjects;

/// <summary>Read-only access to Subjects for the authenticated account.</summary>
public interface ISubjectReader
{
    Task<bool> SubjectExistsAsync(Guid subjectId, CancellationToken cancellationToken);

    /// <summary>Returns class sessions for the inclusive range, excluding flexible VLE entries.</summary>
    Task<IReadOnlyList<SubjectSession>> GetSessionsAsync(
        DateOnly from, DateOnly to, CancellationToken cancellationToken);
}

public sealed record SubjectSession(Guid SubjectId, string SubjectName, string SubjectColor, string? Room, ClassSession Session);
