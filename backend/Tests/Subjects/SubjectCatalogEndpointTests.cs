using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using CampusMate.Api.Common;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace CampusMate.Tests.Subjects;

public sealed class SubjectCatalogEndpointTests
{
    [Fact]
    public async Task OwnedScheduleFollowsSubjectChangesAndIsRemovedWhenSubjectIsDeleted()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync();
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<CurrentUser>();
        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        builder.Services.AddSubjectCatalog();
        builder.Services.AddAuthentication("CatalogTest").AddScheme<AuthenticationSchemeOptions, CatalogTestAuthentication>("CatalogTest", _ => { });
        builder.Services.AddAuthorizationBuilder().AddPolicy(CurrentUser.Policy, policy => policy
            .RequireAuthenticatedUser().RequireAssertion(context => CurrentUser.GetId(context.User).HasValue));
        await using var app = builder.Build();
        app.MapSubjectCatalogEndpoints();
        app.MapSubjectTimetableEndpoints();
        app.MapGet("/catalog-test/{id:guid}", async (Guid id, ISubjectReader reader, CancellationToken ct) =>
        {
            var day = new DateOnly(2026, 12, 7);
            return new ReaderProbe(await reader.SubjectExistsAsync(id, ct),
                (await reader.GetSessionsAsync(day, day, ct)).ToArray());
        }).RequireAuthorization();
        var ownerAccount = User.Create("owner@example.invalid", "test-hash", "Owner", DateTimeOffset.UnixEpoch);
        var otherAccount = User.Create("other@example.invalid", "test-hash", "Other", DateTimeOffset.UnixEpoch);
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Database.EnsureCreatedAsync();
            db.AddRange(ownerAccount, otherAccount);
            await db.SaveChangesAsync();
        }
        await app.StartAsync();

        using var guest = app.GetTestClient();
        using var unauthorized = await guest.GetAsync("/api/v1/subjects");
        Assert.Equal(HttpStatusCode.Unauthorized, unauthorized.StatusCode);
        using var owner = app.GetTestClient();
        owner.DefaultRequestHeaders.Add("Authorization", ownerAccount.Id.ToString());
        using var stranger = app.GetTestClient();
        stranger.DefaultRequestHeaders.Add("Authorization", otherAccount.Id.ToString());

        var input = new SaveSubjectRequest("Âm nhạc dân gian", "#2156BE", null, 3, "Đặng Thị Nhã");
        using var subjectResult = await owner.PostAsJsonAsync("/api/v1/subjects", input);
        Assert.Equal(HttpStatusCode.Created, subjectResult.StatusCode);
        var subject = (await subjectResult.Content.ReadFromJsonAsync<SubjectResponse>())!;
        var subjectUrl = "/api/v1/subjects/" + subject.Id;
        var scheduleInput = new SaveScheduleRequest("Monday", new(2026, 12, 7), new(2026, 12, 14),
            new(8, 0), new(9, 30), "A101", "inPerson");
        using var scheduleResult = await owner.PostAsJsonAsync(subjectUrl + "/schedules", scheduleInput);
        Assert.Equal(HttpStatusCode.Created, scheduleResult.StatusCode);
        var schedule = (await scheduleResult.Content.ReadFromJsonAsync<ScheduleResponse>())!;
        var scheduleUrl = "/api/v1/schedules/" + schedule.Id;
        using var oversizedRoom = await owner.PutAsJsonAsync(scheduleUrl, scheduleInput with { Room = new string('a', 51) });
        Assert.Equal(HttpStatusCode.BadRequest, oversizedRoom.StatusCode);
        using var invalidCredits = await owner.PutAsJsonAsync(subjectUrl, input with { Credits = 0 });
        Assert.Equal(HttpStatusCode.BadRequest, invalidCredits.StatusCode);
        using var foreignSubject = await stranger.GetAsync(subjectUrl);
        Assert.Equal(HttpStatusCode.NotFound, foreignSubject.StatusCode);
        Assert.Empty((await stranger.GetFromJsonAsync<SubjectResponse[]>("/api/v1/subjects"))!);

        var listed = await owner.GetFromJsonAsync<SubjectResponse[]>("/api/v1/subjects");
        var listedSubject = Assert.Single(listed!);
        Assert.Equal(1, listedSubject.ScheduleCount);
        Assert.Equal("Âm nhạc dân gian", listedSubject.Name);
        Assert.Equal("Đặng Thị Nhã", listedSubject.Lecturer);
        using var denied = await stranger.DeleteAsync(scheduleUrl);
        Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);

        var readerUrl = "/catalog-test/" + subject.Id;
        var ownerRead = (await owner.GetFromJsonAsync<ReaderProbe>(readerUrl))!;
        var otherRead = (await stranger.GetFromJsonAsync<ReaderProbe>(readerUrl))!;
        Assert.True(ownerRead.Exists);
        Assert.Equal(schedule.Id, Assert.Single(ownerRead.Sessions).Session.ScheduleId);
        Assert.False(otherRead.Exists);
        Assert.Empty(otherRead.Sessions);

        using var changedSubject = await owner.PutAsJsonAsync(subjectUrl, input with { Name = "Lập trình Android", Color = "#087E72" });
        using var changedSchedule = await owner.PutAsJsonAsync(scheduleUrl, scheduleInput with { Room = "Phòng Mây Đã" });
        Assert.Equal(HttpStatusCode.OK, changedSubject.StatusCode);
        Assert.Equal(HttpStatusCode.OK, changedSchedule.StatusCode);

        const string day = "/api/v1/sessions?from=2026-12-07&to=2026-12-07";
        var visible = Assert.Single((await owner.GetFromJsonAsync<ClassSessionResponse[]>(day))!);
        Assert.Equal(("Lập trình Android", "#087E72", "Phòng Mây Đã"), (visible.SubjectName, visible.SubjectColor, visible.Room));
        Assert.Empty((await stranger.GetFromJsonAsync<ClassSessionResponse[]>(day))!);
        var recurring = await owner.GetFromJsonAsync<ClassSessionResponse[]>(day.Replace("to=2026-12-07", "to=2026-12-14"));
        Assert.Equal(new[] { new DateOnly(2026, 12, 7), new DateOnly(2026, 12, 14) }, recurring!.Select(row => row.Date));

        using var markedVle = await owner.PutAsJsonAsync(scheduleUrl, scheduleInput with { Room = " vle ", Mode = "online" });
        Assert.Equal(HttpStatusCode.OK, markedVle.StatusCode);
        Assert.Empty((await owner.GetFromJsonAsync<ClassSessionResponse[]>(day))!);
        Assert.Equal("vle", Assert.Single((await owner.GetFromJsonAsync<ClassSessionResponse[]>(day + "&includeVle=true"))!).Room);

        using var deleted = await owner.DeleteAsync(subjectUrl);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Empty((await owner.GetFromJsonAsync<ClassSessionResponse[]>(day))!);
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT COUNT(*) FROM ClassSchedule";
        Assert.Equal(0L, await command.ExecuteScalarAsync());
    }

    private sealed record ReaderProbe(bool Exists, SubjectSession[] Sessions);

    private sealed class CatalogTestAuthentication(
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
