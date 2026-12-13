using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using CampusMate.Api;
using CampusMate.Api.Common;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Reminders;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Modules.Tasks;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace CampusMate.Tests.Reminders;

public sealed class ReminderEndpointTests
{
    private const string Url = "/api/v1/reminders";
    private static readonly DateTimeOffset Now = new(2026, 12, 7, 3, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task MovingDeadlineRecalculatesTriggersAndKeepsStableIds()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await using var app = await StartAsync(connection);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var owner = CreateUser("owner");
        var completed = CreateTask(owner, "Đã nộp", new(2026, 12, 7), new(17, 0));
        completed.Complete(Now);
        var withoutDeadline = TaskItem.Create(owner.Id, "Việc chưa có hạn", Now);
        withoutDeadline.Plan(new(2026, 12, 8));
        db.AddRange(owner, completed, withoutDeadline);
        db.Entry(owner).Property(user => user.TimeZoneId).CurrentValue = "Asia/Tokyo";
        await db.SaveChangesAsync();
        using var client = CreateClient(app, owner);

        const string title = "Nộp báo cáo";
        var createTask = new CreateTaskRequest(title, null, null, null, null, new(2026, 12, 7), new(17, 0));
        using var created = await client.PostAsJsonAsync("/api/v1/tasks", createTask);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var task = (await created.Content.ReadFromJsonAsync<TaskResponse>())!;
        var taskUrl = $"/api/v1/tasks/{task.Id}";

        using var firstResponse = await client.GetAsync(Url + "?days=14");
        Assert.Equal(HttpStatusCode.OK, firstResponse.StatusCode);
        Assert.True(firstResponse.Headers.CacheControl?.NoStore);
        var first = Assert.Single((await firstResponse.Content.ReadFromJsonAsync<ReminderResponse[]>())!);
        Assert.Equal($"task:{task.Id}:120", first.Id);
        Assert.Equal("task", first.Kind);
        Assert.Equal(title, first.Title);
        Assert.Equal(task.Id, first.TaskId);
        Assert.Equal(Now.AddHours(3), first.TriggerAtUtc);
        Assert.Equal(TimeSpan.Zero, first.TriggerAtUtc.Offset);

        var moveTask = new UpdateTaskRequest(title, null, null, null, null, new(2026, 12, 9), new(17, 0));
        using var updated = await client.PutAsJsonAsync(taskUrl, moveTask);
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);

        var moved = (await client.GetFromJsonAsync<ReminderResponse[]>(Url))!;
        Assert.Collection(moved,
            reminder =>
            {
                Assert.Equal($"task:{task.Id}:1440", reminder.Id);
                Assert.Equal(new DateTimeOffset(2026, 12, 8, 8, 0, 0, TimeSpan.Zero), reminder.TriggerAtUtc);
            },
            reminder =>
            {
                Assert.Equal(first.Id, reminder.Id);
                Assert.Equal(new DateTimeOffset(2026, 12, 9, 6, 0, 0, TimeSpan.Zero), reminder.TriggerAtUtc);
            });

        using var finished = await client.PostAsync(taskUrl + "/complete", null);
        Assert.Equal(HttpStatusCode.OK, finished.StatusCode);
        Assert.Empty((await client.GetFromJsonAsync<ReminderResponse[]>(Url))!);
    }

    [Fact]
    public async Task ClassRemindersUseAccountTimeZoneAndDoNotExposeAnotherAccount()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await using var app = await StartAsync(connection);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var owner = CreateUser("owner");
        var other = CreateUser("other");
        var subject = Subject.Create(owner.Id, "Lập trình di động", "#2156BE");
        var otherSubject = Subject.Create(other.Id, "Môn học riêng", "#2156BE");
        var schedule = ClassSchedule.Create(subject, DayOfWeek.Tuesday, new(0, 10), new(1, 10),
            new(2026, 12, 8), new(2026, 12, 15));
        var flexibleVle = ClassSchedule.Create(subject, DayOfWeek.Tuesday, new(2, 0), new(3, 0),
            new(2026, 12, 8), new(2026, 12, 15), "VLE", ClassMode.Online);
        var otherSchedule = ClassSchedule.Create(otherSubject, DayOfWeek.Tuesday, new(1, 0), new(2, 0),
            new(2026, 12, 8), new(2026, 12, 15));
        var otherTask = CreateTask(other, "Công việc riêng", new(2026, 12, 7), new(18, 0));
        db.AddRange(owner, other, schedule, flexibleVle, otherSchedule, otherTask);
        db.Entry(owner).Property(user => user.TimeZoneId).CurrentValue = "Asia/Tokyo";
        await db.SaveChangesAsync();

        using var guest = app.GetTestClient();
        using var unauthorized = await guest.GetAsync(Url);
        Assert.Equal(HttpStatusCode.Unauthorized, unauthorized.StatusCode);

        using var client = CreateClient(app, owner);
        var reminders = (await client.GetFromJsonAsync<ReminderResponse[]>(Url + $"?userId={other.Id}"))!;
        Assert.Collection(reminders,
            reminder =>
            {
                Assert.Equal($"class:{schedule.Id}:2026-12-08:30", reminder.Id);
                Assert.Equal("class", reminder.Kind);
                Assert.Equal("Lập trình di động", reminder.Title);
                Assert.Equal(subject.Id, reminder.SubjectId);
                Assert.Equal(schedule.Id, reminder.ScheduleId);
                Assert.Equal(new DateOnly(2026, 12, 8), reminder.OccurrenceDate);
                Assert.Equal(new DateTimeOffset(2026, 12, 7, 14, 40, 0, TimeSpan.Zero), reminder.TriggerAtUtc);
            },
            reminder => Assert.Equal($"class:{schedule.Id}:2026-12-15:30", reminder.Id));

        using var removed = await client.DeleteAsync($"/api/v1/schedules/{schedule.Id}");
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Empty((await client.GetFromJsonAsync<ReminderResponse[]>(Url))!);

        using var otherClient = CreateClient(app, other);
        var otherReminders = (await otherClient.GetFromJsonAsync<ReminderResponse[]>(Url))!;
        Assert.Contains(otherReminders, reminder => reminder.TaskId == otherTask.Id);
        Assert.Contains(otherReminders, reminder => reminder.ScheduleId == otherSchedule.Id);
    }

    [Fact]
    public async Task WindowFiltersByTriggerAndDateOnlyDeadlineUses2359()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await using var app = await StartAsync(connection);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var owner = CreateUser("owner");
        var atNow = CreateTask(owner, "Mốc bằng hiện tại", new(2026, 12, 7), new(12, 0));
        var atCutoff = CreateTask(owner, "Mốc sát cuối 14 ngày", new(2026, 12, 22), new(10, 0));
        var outside = CreateTask(owner, "Mốc ngoài 14 ngày", new(2026, 12, 22), new(10, 1));
        var dateOnly = CreateTask(owner, "Hạn cuối ngày", new(2026, 12, 7), null);
        db.AddRange(owner, atNow, atCutoff, outside, dateOnly);
        await db.SaveChangesAsync();
        using var client = CreateClient(app, owner);

        var reminders = (await client.GetFromJsonAsync<ReminderResponse[]>(Url))!;
        Assert.Collection(reminders,
            reminder =>
            {
                Assert.Equal($"task:{dateOnly.Id}:120", reminder.Id);
                Assert.Equal(new DateTimeOffset(2026, 12, 7, 14, 59, 0, TimeSpan.Zero), reminder.TriggerAtUtc);
            },
            reminder =>
            {
                Assert.Equal($"task:{atCutoff.Id}:1440", reminder.Id);
                Assert.Equal(Now.AddDays(14), reminder.TriggerAtUtc);
            });

        Assert.Equal(reminders[0], Assert.Single((await client.GetFromJsonAsync<ReminderResponse[]>(Url + "?days=1"))!));
        foreach (var query in new[] { "days=0", "days=15", "days=invalid", "days=1&days=14" })
        {
            using var invalid = await client.GetAsync($"{Url}?{query}");
            Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
            Assert.Equal("application/problem+json", invalid.Content.Headers.ContentType?.MediaType);
        }
    }

    private static User CreateUser(string name) => User.Create($"{name}@example.invalid", "test-hash", name, Now);

    private static TaskItem CreateTask(User user, string title, DateOnly date, TimeOnly? time)
    {
        var task = TaskItem.Create(user.Id, title, Now);
        task.ChangeDeadline(date, time);
        return task;
    }

    private static async Task<WebApplication> StartAsync(SqliteConnection connection)
    {
        await connection.OpenAsync();
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Configuration["Jwt:Issuer"] = "CampusMate.ReminderTests";
        builder.Configuration["Jwt:Audience"] = "CampusMate.ReminderTests";
        builder.Configuration["Jwt:SigningKey"] = Guid.NewGuid().ToString();
        builder.Services.AddCampusMateServices(builder.Configuration);
        builder.Services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
        builder.Services.RemoveAll<DbContextOptions<AppDbContext>>();
        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        builder.Services.AddSingleton<TimeProvider>(new FixedTimeProvider());
        builder.Services.AddAuthentication("RemindersTest")
            .AddScheme<AuthenticationSchemeOptions, ReminderTestAuthentication>("RemindersTest", _ => { });
        var app = builder.Build();
        app.UseExceptionHandler();
        app.MapEndpoints();
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Database.EnsureCreatedAsync();
        }
        await app.StartAsync();
        return app;
    }

    private static HttpClient CreateClient(WebApplication app, User user)
    {
        var client = app.GetTestClient();
        client.DefaultRequestHeaders.Add("Authorization", user.Id.ToString());
        return client;
    }

    private sealed class FixedTimeProvider : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed class ReminderTestAuthentication(
        IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Guid.TryParse(Request.Headers.Authorization.ToString(), out var user))
                return Task.FromResult(AuthenticateResult.NoResult());

            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, user.ToString())], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name)));
        }
    }
}
