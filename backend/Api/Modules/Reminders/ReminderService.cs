using CampusMate.Api.Common;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Modules.Tasks;

namespace CampusMate.Api.Modules.Reminders;

internal sealed class ReminderService(
    ISubjectReader subjectReader, ITaskReader taskReader, ICurrentAccountTimeZone accountTimeZone, TimeProvider clock)
{
    private const int ClassLeadMinutes = 30;
    private const int DayLeadMinutes = 24 * 60;
    private const int TwoHourLeadMinutes = 2 * 60;

    public async Task<ReminderResponse[]> GetRemindersAsync(int days, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var cutoff = now.AddDays(days);
        var timeZone = await accountTimeZone.GetTimeZoneAsync(cancellationToken);

        // Read events that can fall beyond the window while their notification is inside it.
        var firstDate = LocalDate(now, timeZone);
        var tasks = await taskReader.GetOpenDeadlinesAsync(
            firstDate, LocalDate(cutoff.AddMinutes(DayLeadMinutes), timeZone), cancellationToken);
        var classes = await subjectReader.GetSessionsAsync(
            firstDate, LocalDate(cutoff.AddMinutes(ClassLeadMinutes), timeZone), cancellationToken);
        var reminders = new List<ReminderResponse>();

        foreach (var task in tasks)
        {
            AddTaskReminder(task, DayLeadMinutes);
            AddTaskReminder(task, TwoHourLeadMinutes);
        }

        foreach (var entry in classes)
        {
            var session = entry.Session;
            var localStart = session.Date.ToDateTime(session.StartTime);
            var startsAt = new DateTimeOffset(localStart, timeZone.GetUtcOffset(localStart));
            var trigger = startsAt.ToUniversalTime().AddMinutes(-ClassLeadMinutes);
            if (IsInWindow(trigger))
            {
                reminders.Add(new ReminderResponse(
                    FormattableString.Invariant($"class:{session.ScheduleId}:{session.Date:yyyy-MM-dd}:{ClassLeadMinutes}"),
                    "class", entry.SubjectName, trigger, null, entry.SubjectId, session.ScheduleId, session.Date));
            }
        }

        return reminders.OrderBy(reminder => reminder.TriggerAtUtc)
            .ThenBy(reminder => reminder.Id, StringComparer.Ordinal)
            .ToArray();

        void AddTaskReminder(TaskDeadline task, int leadMinutes)
        {
            var trigger = task.DueAt.ToUniversalTime().AddMinutes(-leadMinutes);
            if (IsInWindow(trigger))
            {
                reminders.Add(new ReminderResponse(
                    FormattableString.Invariant($"task:{task.TaskId}:{leadMinutes}"),
                    "task", task.Title, trigger, task.TaskId, null, null, null));
            }
        }

        bool IsInWindow(DateTimeOffset trigger) => trigger > now && trigger <= cutoff;
    }

    private static DateOnly LocalDate(DateTimeOffset instant, TimeZoneInfo timeZone) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(instant, timeZone).DateTime);
}
