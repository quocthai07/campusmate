namespace CampusMate.Api.Modules.Subjects;

public sealed record ClassSession(
    Guid ScheduleId,
    Guid SubjectId,
    string SubjectName,
    DateOnly Date,
    TimeOnly StartTime,
    TimeOnly EndTime,
    string? Room);
