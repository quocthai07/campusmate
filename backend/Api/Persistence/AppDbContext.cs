using Microsoft.EntityFrameworkCore;

using CampusMate.Api.Common;
using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Materials;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Modules.Tasks;

namespace CampusMate.Api.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options, CurrentUser currentUser) : DbContext(options)
{
    private Guid? CurrentUserId => currentUser.Id;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        FilterByOwner<Subject>(modelBuilder);
        FilterByOwner<ClassSchedule>(modelBuilder);
        FilterByOwner<TaskItem>(modelBuilder);
        FilterByOwner<Document>(modelBuilder);
        FilterByOwner<Note>(modelBuilder);
        FilterByOwner<FocusSettings>(modelBuilder);
        FilterByOwner<FocusSession>(modelBuilder);
        FilterByOwner<Reward>(modelBuilder);
    }

    private void FilterByOwner<TEntity>(ModelBuilder modelBuilder) where TEntity : class, IUserOwned =>
        modelBuilder.Entity<TEntity>().HasQueryFilter(row => row.UserId == CurrentUserId);
}
