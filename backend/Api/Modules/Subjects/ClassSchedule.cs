using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Subjects;

public class ClassSchedule : IUserOwned
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public Guid SubjectId { get; private set; }
    public Subject Subject { get; private set; } = null!;
    public DayOfWeek DayOfWeek { get; private set; }
    public TimeOnly StartTime { get; private set; }
    public TimeOnly EndTime { get; private set; }
    public DateOnly EffectiveFrom { get; private set; }
    public DateOnly EffectiveTo { get; private set; }
    public string? Room { get; private set; }
    public ClassMode Mode { get; private set; }

    private ClassSchedule() { }

    public static ClassSchedule Create(Subject subject, DayOfWeek day, TimeOnly start, TimeOnly end, DateOnly from,
        DateOnly to, string? room = null, ClassMode mode = ClassMode.OnSite)
    {
        ArgumentNullException.ThrowIfNull(subject);
        var schedule = new ClassSchedule
        {
            Id = Guid.NewGuid(),
            UserId = subject.UserId,
            SubjectId = subject.Id,
            Subject = subject
        };
        schedule.Update(day, start, end, from, to, room, mode);
        return schedule;
    }

    public void Update(DayOfWeek day, TimeOnly start, TimeOnly end, DateOnly from, DateOnly to, string? room, ClassMode mode)
    {
        if (!Enum.IsDefined(day))
            throw new ArgumentOutOfRangeException(nameof(day));
        if (!Enum.IsDefined(mode))
            throw new ArgumentOutOfRangeException(nameof(mode));
        if (end <= start)
            throw new ArgumentException("End time must be after start time.", nameof(end));
        if (to < from)
            throw new ArgumentException("Effective end date must not be before the start date.", nameof(to));

        DayOfWeek = day;
        StartTime = start;
        EndTime = end;
        EffectiveFrom = from;
        EffectiveTo = to;
        Room = string.IsNullOrWhiteSpace(room) ? null : room.Trim();
        Mode = mode;
    }

    public IReadOnlyList<ClassSession> GetSessions(DateOnly from, DateOnly to)
    {
        if (to < from)
            throw new ArgumentOutOfRangeException(nameof(to), "The end date must be on or after the start date.");

        var start = from > EffectiveFrom ? from : EffectiveFrom;
        var end = to < EffectiveTo ? to : EffectiveTo;
        var sessions = new List<ClassSession>();
        if (end < start)
            return sessions;

        var first = start.DayNumber + ((int)DayOfWeek - (int)start.DayOfWeek + 7) % 7;
        for (var day = first; day <= end.DayNumber; day += 7)
            sessions.Add(new ClassSession(Id, SubjectId, Subject.Name, DateOnly.FromDayNumber(day), StartTime, EndTime, Room));

        return sessions;
    }
}
