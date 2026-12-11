using CampusMate.Api.Common;
using CampusMate.Api.Modules.Tasks;
using Xunit;

namespace CampusMate.Tests.Tasks;

public sealed class TaskContractsTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 11, 10, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(0)]
    [InlineData(10)]
    [InlineData(50)]
    [InlineData(100)]
    public void ProgressInStepsOfTenIsAccepted(int percent)
    {
        Assert.Empty(new UpdateProgressRequest(percent).Validate());
    }

    [Theory]
    [InlineData(5)]
    [InlineData(55)]
    [InlineData(-10)]
    [InlineData(110)]
    public void ProgressOutsideTheStepsIsRejected(int percent)
    {
        var errors = new UpdateProgressRequest(percent).Validate();

        Assert.Equal(new[] { FieldErrorCodes.InvalidValue }, errors["progressPercent"]);
    }

    [Fact]
    public void MissingProgressIsRequired()
    {
        var errors = new UpdateProgressRequest(null).Validate();

        Assert.Equal(new[] { FieldErrorCodes.Required }, errors["progressPercent"]);
    }

    [Fact]
    public void UpdateRequestUsesTheSameRulesAsCreate()
    {
        var errors = new UpdateTaskRequest("  ", null, "Urgent", null, null, null, null).Validate();

        Assert.Equal(new[] { FieldErrorCodes.Required }, errors["title"]);
        Assert.Equal(new[] { FieldErrorCodes.InvalidValue }, errors["priority"]);
    }

    [Fact]
    public void RemovingTheDueDateButKeepingTheTimeIsRejectedAndKeepsTheOldDeadline()
    {
        var task = TaskItem.Create(Guid.NewGuid(), "Đồ án", Now);
        var dueDate = new DateOnly(2026, 12, 20);
        var dueTime = new TimeOnly(23, 0);
        task.ChangeDeadline(dueDate, dueTime);

        var error = Assert.Throws<DomainException>(() => task.ChangeDeadline(null, dueTime));

        Assert.Equal("due_time_requires_due_date", error.Code);
        Assert.Equal(dueDate, task.DueDate);
        Assert.Equal(dueTime, task.DueTime);
    }

    [Theory]
    [InlineData(2, 3, 67)]
    [InlineData(1, 3, 33)]
    [InlineData(1, 2, 50)]
    [InlineData(3, 3, 100)]
    [InlineData(0, 4, 0)]
    public void CompletionPercentIsRoundedToTheNearestInteger(int completed, int total, int expected)
    {
        Assert.Equal(expected, TaskQueries.CompletionPercent(completed, total));
    }
}
