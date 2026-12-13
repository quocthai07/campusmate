namespace CampusMate.Api.Modules.Reminders;

public sealed record ReminderResponse(
    string Id,
    string Kind,
    string Title,
    DateTimeOffset TriggerAtUtc,
    Guid? TaskId,
    Guid? SubjectId,
    Guid? ScheduleId,
    DateOnly? OccurrenceDate);
