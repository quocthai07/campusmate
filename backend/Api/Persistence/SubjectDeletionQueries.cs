using CampusMate.Api.Modules.Materials;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Modules.Tasks;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Persistence;

internal static class SubjectDeletionQueries
{
    public static Task<SubjectDeletionImpactResponse?> ReadSubjectDeletionImpactAsync(
        this AppDbContext db, Guid subjectId, CancellationToken ct) =>
        db.Set<Subject>().Where(subject => subject.Id == subjectId)
            .Select(subject => new SubjectDeletionImpactResponse(
                db.Set<ClassSchedule>().Count(schedule => schedule.SubjectId == subject.Id),
                db.Set<TaskItem>().Count(task => task.SubjectId == subject.Id),
                db.Set<Note>().Count(note => note.SubjectId == subject.Id),
                db.Set<Document>().Count(document => document.SubjectId == subject.Id)))
            .SingleOrDefaultAsync(ct);
}
