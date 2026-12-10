using System.Globalization;
using CampusMate.Api.Common;
using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Subjects;

internal sealed class SubjectCatalogService(AppDbContext db, CurrentUser currentUser) : ISubjectReader
{
    private IQueryable<Subject> Subjects => db.Set<Subject>();
    private IQueryable<ClassSchedule> Schedules => db.Set<ClassSchedule>();

    public Task<bool> SubjectExistsAsync(Guid subjectId, CancellationToken cancellationToken) =>
        Subjects.AnyAsync(row => row.Id == subjectId, cancellationToken);

    public Task<SubjectResponse[]> ListSubjectsAsync(CancellationToken ct) =>
        SubjectResponses(Subjects.OrderBy(row => row.Name).ThenBy(row => row.Id)).ToArrayAsync(ct);

    public Task<SubjectResponse?> GetSubjectAsync(Guid id, CancellationToken ct) =>
        SubjectResponses(Subjects.Where(row => row.Id == id)).SingleOrDefaultAsync(ct);

    public Task<SubjectDeletionImpactResponse?> GetDeletionImpactAsync(Guid id, CancellationToken ct) =>
        db.ReadSubjectDeletionImpactAsync(id, ct);

    private IQueryable<SubjectResponse> SubjectResponses(IQueryable<Subject> subjects) =>
        subjects.AsNoTracking().Select(subject => new SubjectResponse(
            subject.Id, subject.Name, subject.Color, subject.Code, subject.Credits, subject.Lecturer,
            Schedules.Count(schedule => schedule.SubjectId == subject.Id)));

    public async Task<SubjectResponse> CreateSubjectAsync(SaveSubjectRequest input, CancellationToken ct)
    {
        var subject = Subject.Create(currentUser.Id!.Value, input.Name!, input.Color!, input.Code, input.Credits, input.Lecturer);
        db.Add(subject);
        await db.SaveChangesAsync(ct);
        return new(subject.Id, subject.Name, subject.Color, subject.Code, subject.Credits, subject.Lecturer, 0);
    }

    public async Task<SubjectResponse?> UpdateSubjectAsync(Guid id, SaveSubjectRequest input, CancellationToken ct)
    {
        var subject = await Subjects.SingleOrDefaultAsync(row => row.Id == id, ct);
        if (subject is null) return null;

        subject.Update(input.Name!, input.Color!, input.Code, input.Credits, input.Lecturer);
        await db.SaveChangesAsync(ct);
        return await GetSubjectAsync(id, ct);
    }

    public async Task<bool> DeleteSubjectAsync(Guid id, CancellationToken ct) =>
        await Subjects.Where(row => row.Id == id).ExecuteDeleteAsync(ct) != 0;

    public async Task<ScheduleResponse[]?> ListSchedulesAsync(Guid subjectId, CancellationToken ct)
    {
        if (!await Subjects.AnyAsync(row => row.Id == subjectId, ct)) return null;

        var schedules = await Schedules.AsNoTracking().Where(row => row.SubjectId == subjectId).ToArrayAsync(ct);
        return schedules.OrderBy(row => ((int)row.DayOfWeek + 6) % 7).ThenBy(row => row.StartTime)
            .Select(ToResponse).ToArray();
    }

    public async Task<ScheduleResponse?> GetScheduleAsync(Guid id, CancellationToken ct)
    {
        var schedule = await Schedules.AsNoTracking().SingleOrDefaultAsync(row => row.Id == id, ct);
        return schedule is null ? null : ToResponse(schedule);
    }

    public async Task<ScheduleResponse?> CreateScheduleAsync(Guid subjectId, SaveScheduleRequest input, CancellationToken ct)
    {
        var subject = await Subjects.SingleOrDefaultAsync(row => row.Id == subjectId, ct);
        if (subject is null) return null;

        var schedule = ClassSchedule.Create(subject, Enum.Parse<DayOfWeek>(input.Weekday!), input.StartsAt!.Value,
            input.EndsAt!.Value, input.StartsOn!.Value, input.EndsOn!.Value, input.Room, ParseMode(input));
        db.Add(schedule);
        await db.SaveChangesAsync(ct);
        return ToResponse(schedule);
    }

    public async Task<ScheduleResponse?> UpdateScheduleAsync(Guid id, SaveScheduleRequest input, CancellationToken ct)
    {
        var schedule = await Schedules.SingleOrDefaultAsync(row => row.Id == id, ct);
        if (schedule is null) return null;

        ApplySchedule(schedule, input);
        await db.SaveChangesAsync(ct);
        return ToResponse(schedule);
    }

    public async Task<bool> DeleteScheduleAsync(Guid id, CancellationToken ct) =>
        await Schedules.Where(row => row.Id == id).ExecuteDeleteAsync(ct) != 0;

    public Task<IReadOnlyList<SubjectSession>> GetSessionsAsync(
        DateOnly from, DateOnly to, CancellationToken cancellationToken) =>
        GetSessionsAsync(from, to, includeVle: false, cancellationToken);

    public async Task<IReadOnlyList<SubjectSession>> GetSessionsAsync(
        DateOnly from, DateOnly to, bool includeVle, CancellationToken cancellationToken)
    {
        var schedules = await Schedules.AsNoTracking().Include(row => row.Subject)
            .Where(row => row.EffectiveFrom <= to && row.EffectiveTo >= from)
            .ToArrayAsync(cancellationToken);

        return schedules
            .Where(row => includeVle || !string.Equals(row.Room?.Trim(), "VLE", StringComparison.OrdinalIgnoreCase))
            .SelectMany(row => row.GetSessions(from, to), (row, session) =>
                new SubjectSession(row.SubjectId, row.Subject.Name, row.Subject.Color, row.Room, session))
            .OrderBy(row => row.Session.Date)
            .ThenBy(row => row.Session.StartTime)
            .ThenBy(row => row.Session.ScheduleId)
            .ToArray();
    }

    private static void ApplySchedule(ClassSchedule schedule, SaveScheduleRequest input) =>
        schedule.Update(Enum.Parse<DayOfWeek>(input.Weekday!), input.StartsAt!.Value, input.EndsAt!.Value,
            input.StartsOn!.Value, input.EndsOn!.Value, input.Room, ParseMode(input));

    private static ClassMode ParseMode(SaveScheduleRequest input) =>
        input.Mode == "online" ? ClassMode.Online : ClassMode.OnSite;

    private static ScheduleResponse ToResponse(ClassSchedule row) =>
        new(row.Id, row.SubjectId, row.DayOfWeek.ToString(), row.EffectiveFrom, row.EffectiveTo,
            row.StartTime.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
            row.EndTime.ToString("HH:mm:ss", CultureInfo.InvariantCulture), row.Room,
            row.Mode == ClassMode.Online ? "online" : "inPerson");
}
