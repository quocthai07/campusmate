using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using CampusMate.Api.Common;
using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace CampusMate.Tests.Focus;

public sealed class FocusEndpointTests : IAsyncLifetime
{
    private static readonly DateTimeOffset Start = new(2026, 12, 9, 20, 0, 0, TimeSpan.FromHours(7));
    private readonly SqliteConnection connection = new("Data Source=:memory:;Foreign Keys=True");
    private WebApplication app = null!;
    private HttpClient owner = null!;
    private HttpClient stranger = null!;

    public async Task InitializeAsync()
    {
        await connection.OpenAsync();
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<CurrentUser>().AddScoped<ICurrentUser>(provider => provider.GetRequiredService<CurrentUser>());
        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        builder.Services.AddFocusModule();
        builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
        builder.Services.AddProblemDetails();
        builder.Services.AddAuthentication("FocusTest").AddScheme<AuthenticationSchemeOptions, FocusTestAuthentication>("FocusTest", _ => { });
        builder.Services.AddAuthorizationBuilder().AddPolicy(CurrentUser.Policy, policy => policy
            .RequireAuthenticatedUser().RequireAssertion(context => CurrentUser.GetId(context.User).HasValue));
        app = builder.Build();
        app.UseExceptionHandler();
        app.MapFocusEndpoints();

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
        owner = ClientFor(ownerAccount.Id);
        stranger = ClientFor(otherAccount.Id);
    }

    public async Task DisposeAsync()
    {
        owner.Dispose();
        stranger.Dispose();
        await app.DisposeAsync();
        await connection.DisposeAsync();
    }

    [Fact]
    public async Task ResendingTheSameSessionIdAddsPointsOnlyOnce()
    {
        var request = Session(Start);

        using var first = await owner.PostAsJsonAsync("/api/v1/pomodoro-sessions", request);
        using var again = await owner.PostAsJsonAsync("/api/v1/pomodoro-sessions", request);

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
        var replay = await again.Content.ReadFromJsonAsync<RecordFocusSessionResponse>();
        Assert.Equal(request.Id, replay!.Session.Id);
        Assert.Equal(5, replay.Points.TotalPoints);
        Assert.Equal(5, (await PointsAsync(owner)).TotalPoints);
    }

    [Fact]
    public async Task ClaimingWithoutEnoughPointsIsRejected()
    {
        var reward = await CreateRewardAsync("Xem phim", 50);
        await RecordSessionAsync(Start);

        using var claim = await owner.PostAsync($"/api/v1/rewards/{reward.Id}/claim", null);

        Assert.Equal(HttpStatusCode.BadRequest, claim.StatusCode);
        Assert.Equal("not_enough_points", (await ProblemAsync(claim)).GetProperty("code").GetString());
        var stored = Assert.Single((await owner.GetFromJsonAsync<List<RewardResponse>>("/api/v1/rewards"))!);
        Assert.Equal(RewardStatus.Locked, stored.Status);
        Assert.Equal(45, stored.MissingPoints);
        Assert.Null(stored.ClaimedAt);
    }

    [Fact]
    public async Task ClaimingTwiceKeepsTheFirstClaimAndTheTotal()
    {
        var first50 = await CreateRewardAsync("Tra sua", 50);
        var next100 = await CreateRewardAsync("Xem phim", 100);
        for (var i = 0; i < 10; i++)
            await RecordSessionAsync(Start.AddHours(i));

        var firstClaim = await ClaimAsync(first50.Id);
        var secondClaim = await ClaimAsync(first50.Id);

        Assert.Equal(RewardStatus.Claimed, firstClaim.Status);
        Assert.NotNull(firstClaim.ClaimedAt);
        Assert.Equal(firstClaim.ClaimedAt, secondClaim.ClaimedAt);
        var points = await PointsAsync(owner);
        Assert.Equal(50, points.TotalPoints);
        Assert.Equal(next100.Id, points.NextReward!.Id);
        Assert.Equal(50, points.NextReward.MissingPoints);
    }

    [Fact]
    public async Task AnotherAccountGetsNotFoundForSomeoneElsesReward()
    {
        var reward = await CreateRewardAsync("Du lich", 10);
        await RecordSessionAsync(Start);

        using var update = await stranger.PutAsJsonAsync($"/api/v1/rewards/{reward.Id}", new SaveRewardRequest("Khac", 1));
        using var claim = await stranger.PostAsync($"/api/v1/rewards/{reward.Id}/claim", null);
        using var delete = await stranger.DeleteAsync($"/api/v1/rewards/{reward.Id}");

        Assert.Equal(HttpStatusCode.NotFound, update.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, claim.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, delete.StatusCode);
        Assert.Empty((await stranger.GetFromJsonAsync<List<RewardResponse>>("/api/v1/rewards"))!);
        Assert.Equal(0, (await PointsAsync(stranger)).TotalPoints);
        Assert.Equal("Du lich", Assert.Single((await owner.GetFromJsonAsync<List<RewardResponse>>("/api/v1/rewards"))!).Name);
    }

    [Fact]
    public async Task InvalidInputReturnsFieldErrorsAndSavesNothing()
    {
        using var settings = await owner.PutAsJsonAsync("/api/v1/focus-settings", new UpdateFocusSettingsRequest(4, 101));
        using var unfinished = await owner.PostAsJsonAsync("/api/v1/pomodoro-sessions",
            new RecordFocusSessionRequest(Guid.NewGuid(), 25, 5, Start, Start.AddMinutes(10)));
        using var nameless = await owner.PostAsJsonAsync("/api/v1/rewards", new SaveRewardRequest(" ", 0));

        var settingsErrors = (await ProblemAsync(settings)).GetProperty("errors");
        Assert.Equal("out_of_range", settingsErrors.GetProperty("focusMinutes")[0].GetString());
        Assert.Equal("out_of_range", settingsErrors.GetProperty("pointsPerSession")[0].GetString());
        Assert.Equal("too_short", (await ProblemAsync(unfinished)).GetProperty("errors").GetProperty("endedAt")[0].GetString());
        var rewardErrors = (await ProblemAsync(nameless)).GetProperty("errors");
        Assert.Equal("required", rewardErrors.GetProperty("name")[0].GetString());
        Assert.Equal("out_of_range", rewardErrors.GetProperty("requiredPoints")[0].GetString());
        Assert.Equal(25, (await owner.GetFromJsonAsync<FocusSettingsResponse>("/api/v1/focus-settings"))!.FocusMinutes);
        Assert.Equal(0, (await PointsAsync(owner)).TotalPoints);
    }

    private HttpClient ClientFor(Guid accountId)
    {
        var client = app.GetTestClient();
        client.DefaultRequestHeaders.Add("Authorization", accountId.ToString());
        return client;
    }

    private static RecordFocusSessionRequest Session(DateTimeOffset startedAt) =>
        new(Guid.NewGuid(), 25, 5, startedAt, startedAt.AddMinutes(25));

    private async Task RecordSessionAsync(DateTimeOffset startedAt)
    {
        using var response = await owner.PostAsJsonAsync("/api/v1/pomodoro-sessions", Session(startedAt));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private async Task<RewardResponse> CreateRewardAsync(string name, int requiredPoints)
    {
        using var response = await owner.PostAsJsonAsync("/api/v1/rewards", new SaveRewardRequest(name, requiredPoints));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<RewardResponse>())!;
    }

    private async Task<RewardResponse> ClaimAsync(Guid rewardId)
    {
        using var response = await owner.PostAsync($"/api/v1/rewards/{rewardId}/claim", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<RewardResponse>())!;
    }

    private static async Task<FocusPointsResponse> PointsAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<FocusPointsResponse>("/api/v1/points"))!;

    private static async Task<JsonElement> ProblemAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    private sealed class FocusTestAuthentication(
        IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Guid.TryParse(Request.Headers.Authorization.ToString(), out var account))
                return Task.FromResult(AuthenticateResult.NoResult());

            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, account.ToString())], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name)));
        }
    }
}
