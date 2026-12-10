namespace CampusMate.Api.Modules.Subjects;

public sealed record SaveSubjectRequest(string? Name, string? Color, string? Code, int? Credits, string? Lecturer);

public sealed record SubjectResponse(Guid Id, string Name, string Color, string? Code, int? Credits, string? Lecturer,
    int ScheduleCount);

public sealed record SubjectDeletionImpactResponse(int ScheduleCount, int TaskCount, int NoteCount, int DocumentCount);

public sealed record SaveScheduleRequest(string? Weekday, DateOnly? StartsOn, DateOnly? EndsOn,
    TimeOnly? StartsAt, TimeOnly? EndsAt, string? Room, string? Mode);

public sealed record ScheduleResponse(Guid Id, Guid SubjectId, string Weekday, DateOnly StartsOn, DateOnly EndsOn,
    string StartsAt, string EndsAt, string? Room, string Mode);

public sealed record ClassSessionResponse(
    Guid ScheduleId, Guid SubjectId, string SubjectName, string SubjectColor,
    DateOnly Date, string StartsAt, string EndsAt, string? Room);
