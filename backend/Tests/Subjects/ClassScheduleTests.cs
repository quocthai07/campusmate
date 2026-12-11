using CampusMate.Api.Modules.Subjects;
using Xunit;

namespace CampusMate.Tests.Subjects;

public sealed class ClassScheduleTests
{
    [Theory]
    [InlineData(1, 31, 7, 14)]
    [InlineData(8, 15, 14)]
    [InlineData(7, 7, 7)]
    [InlineData(14, 14, 14)]
    [InlineData(8, 13)]
    [InlineData(15, 31)]
    public void UsesBothInclusiveRanges(int from, int to, params int[] expectedDays)
    {
        var schedule = Create(DayOfWeek.Monday, December(7), December(14));

        var sessions = schedule.GetSessions(December(from), December(to));

        Assert.Equal(expectedDays.Select(December), sessions.Select(session => session.Date));
        Assert.All(sessions, session => Assert.Equal(schedule.Id, session.ScheduleId));
    }

    [Fact]
    public void IncludesLastRepresentableDateWithoutOverflow()
    {
        var day = DateOnly.MaxValue;
        var schedule = Create(day.DayOfWeek, day, day);

        Assert.Equal(day, Assert.Single(schedule.GetSessions(day, day)).Date);
        Assert.Empty(Create(DayOfWeek.Monday, day, day).GetSessions(day, day));
    }

    [Fact]
    public void RejectsReversedQueryRange()
    {
        var schedule = Create(DayOfWeek.Monday, December(7), December(14));

        Assert.Throws<ArgumentOutOfRangeException>(() => schedule.GetSessions(December(14), December(7)));
    }

    private static ClassSchedule Create(DayOfWeek weekday, DateOnly from, DateOnly to) =>
        ClassSchedule.Create(Subject.Create(Guid.NewGuid(), "Lập trình Android", "#2156BE"),
            weekday, new TimeOnly(8, 0), new TimeOnly(9, 30), from, to);

    private static DateOnly December(int day) => new(2026, 12, day);
}
