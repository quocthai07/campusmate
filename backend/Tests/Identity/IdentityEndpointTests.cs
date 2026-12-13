using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using CampusMate.Api;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Xunit;

namespace CampusMate.Tests.Identity;

public sealed class IdentityEndpointTests : IAsyncLifetime
{
    private const string Email = "student@example.invalid";
    private readonly string password = RandomNumberGenerator.GetHexString(24);
    private readonly SqliteConnection connection = new("Data Source=:memory:;Foreign Keys=True");
    private readonly TestClock clock = new();
    private readonly TestMailbox mailbox = new();
    private readonly TestGoogleVerifier google = new();
    private WebApplication app = null!;
    private HttpClient client = null!;

    public async Task InitializeAsync()
    {
        await connection.OpenAsync();
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Configuration["Jwt:Issuer"] = "CampusMate.Tests";
        builder.Configuration["Jwt:Audience"] = "CampusMate.Tests";
        builder.Configuration["Jwt:SigningKey"] = RandomNumberGenerator.GetHexString(64);
        builder.Services.AddCampusMateServices(builder.Configuration);
        builder.Services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
        builder.Services.RemoveAll<DbContextOptions<AppDbContext>>();
        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        builder.Services.AddSingleton<TimeProvider>(clock);
        builder.Services.AddSingleton<IIdentityEmailSender>(mailbox);
        builder.Services.AddSingleton<IGoogleTokenVerifier>(google);

        app = builder.Build();
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapIdentityEndpoints();
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.EnsureCreatedAsync();
        await app.StartAsync();
        client = app.GetTestClient();
    }

    public async Task DisposeAsync()
    {
        client.Dispose();
        await app.DisposeAsync();
        await connection.DisposeAsync();
    }

    [Fact]
    public async Task RegistrationRequiresProofOfEmailAndTheCodeIsSingleUse()
    {
        await RegisterAsync();
        await AssertResultAsync("login", new { email = Email, password },
            HttpStatusCode.Forbidden, "email_not_verified");
        var verification = new { email = Email, code = mailbox.CodeFor(CodePurpose.VerifyEmail) };
        var session = await StartSessionAsync("verify-email", verification);

        Assert.Equal(Email, session.User.Email);
        Assert.Equal(TimeSpan.FromMinutes(15), session.ExpiresAt - clock.GetUtcNow());
        Assert.Equal(TimeSpan.FromDays(30), session.RefreshExpiresAt - clock.GetUtcNow());
        await AssertAccountAsync(session);
        await AssertResultAsync("verify-email", verification, HttpStatusCode.BadRequest, "invalid_code");
    }

    [Fact]
    public async Task ResendingIsThrottledAndCodesExpireAfterTenMinutes()
    {
        await RegisterAsync();
        var request = new { email = Email };
        await AssertResultAsync("resend-verification", request, HttpStatusCode.TooManyRequests);
        Assert.Equal(1, mailbox.Count);
        clock.Advance(TimeSpan.FromMinutes(1));
        await AssertResultAsync("resend-verification", request, HttpStatusCode.NoContent);
        Assert.Equal(2, mailbox.Count);

        clock.Advance(TimeSpan.FromMinutes(10).Add(TimeSpan.FromSeconds(1)));
        await AssertResultAsync("verify-email", new { email = Email, code = mailbox.CodeFor(CodePurpose.VerifyEmail) },
            HttpStatusCode.BadRequest, "invalid_code");
    }

    [Fact]
    public async Task FiveFailedAttemptsInvalidateTheVerificationCode()
    {
        await RegisterAsync();
        var code = mailbox.CodeFor(CodePurpose.VerifyEmail);
        var wrongCode = code == "000000" ? "000001" : "000000";
        for (var i = 0; i < 5; i++)
        {
            await AssertResultAsync("verify-email", new { email = Email, code = wrongCode },
                HttpStatusCode.BadRequest, "invalid_code");
        }
        await AssertResultAsync("verify-email", new { email = Email, code }, HttpStatusCode.BadRequest, "invalid_code");
    }

    [Fact]
    public async Task FailedEmailDeliveryRollsBackRegistrationAndRetainsTheLastSentCode()
    {
        mailbox.Unavailable = true;
        await AssertResultAsync("register", new { email = Email, password, fullName = "Sinh Viên" },
            HttpStatusCode.ServiceUnavailable, "email_unavailable");
        mailbox.Unavailable = false;
        await RegisterAsync();
        var code = mailbox.CodeFor(CodePurpose.VerifyEmail);
        clock.Advance(TimeSpan.FromMinutes(1));
        mailbox.Unavailable = true;
        await AssertResultAsync("resend-verification", new { email = Email },
            HttpStatusCode.ServiceUnavailable, "email_unavailable");
        await StartSessionAsync("verify-email", new { email = Email, code });
    }

    [Fact]
    public async Task VerificationAndPasswordResetCodesCannotBeInterchanged()
    {
        await RegisterAsync();
        var code = mailbox.CodeFor(CodePurpose.VerifyEmail);
        await AssertResultAsync("reset-password", new { email = Email, code, newPassword = password },
            HttpStatusCode.BadRequest, "invalid_code");
        await StartSessionAsync("verify-email", new { email = Email, code });
        await AssertResultAsync("forgot-password", new { email = Email }, HttpStatusCode.NoContent);
        await AssertResultAsync("verify-email", new { email = Email, code = mailbox.CodeFor(CodePurpose.ResetPassword) },
            HttpStatusCode.BadRequest, "invalid_code");
    }

    [Fact]
    public async Task FiveWrongPasswordsBlockLoginForFifteenMinutes()
    {
        await RegisterAndVerifyAsync();
        var wrong = new { email = Email, password = RandomNumberGenerator.GetHexString(20) };
        for (var i = 0; i < 4; i++)
            await AssertResultAsync("login", wrong, HttpStatusCode.Unauthorized, "invalid_credentials");
        await AssertResultAsync("login", wrong, HttpStatusCode.TooManyRequests, "rate_limited");
        clock.Advance(TimeSpan.FromMinutes(14));
        await AssertResultAsync("login", new { email = Email, password }, HttpStatusCode.TooManyRequests, "rate_limited");
        clock.Advance(TimeSpan.FromMinutes(1));
        await StartSessionAsync("login", new { email = Email, password });
    }

    [Fact]
    public async Task PasswordResetIsSingleUseAndRevokesEveryDevice()
    {
        var first = await RegisterAndVerifyAsync();
        var second = await StartSessionAsync("login", new { email = Email, password });
        await AssertResultAsync("forgot-password", new { email = "unknown@example.invalid" }, HttpStatusCode.NoContent);
        Assert.Equal(1, mailbox.Count);
        await AssertResultAsync("forgot-password", new { email = Email }, HttpStatusCode.NoContent);
        var newPassword = RandomNumberGenerator.GetHexString(24);
        var reset = new { email = Email, code = mailbox.CodeFor(CodePurpose.ResetPassword), newPassword };
        await AssertResultAsync("reset-password", reset, HttpStatusCode.NoContent);
        await AssertResultAsync("reset-password", reset, HttpStatusCode.BadRequest, "invalid_code");

        await AssertRevokedAsync(first);
        await AssertRevokedAsync(second);
        await AssertResultAsync("login", new { email = Email, password }, HttpStatusCode.Unauthorized);
        var afterReset = await StartSessionAsync("login", new { email = Email, password = newPassword });
        Assert.Equal(first.User.Id, afterReset.User.Id);
    }

    [Fact]
    public async Task RefreshRotatesTheTokenAndLogoutOnlyRevokesThatDevice()
    {
        var first = await RegisterAndVerifyAsync();
        var second = await StartSessionAsync("login", new { email = Email, password });
        var rotated = await StartSessionAsync("refresh", new { first.RefreshToken });
        Assert.Equal(first.User.Id, rotated.User.Id);
        Assert.False(first.RefreshToken == rotated.RefreshToken);
        await AssertResultAsync("refresh", new { first.RefreshToken }, HttpStatusCode.Unauthorized);
        await AssertAccountAsync(rotated);

        await AssertResultAsync("logout", new { rotated.RefreshToken }, HttpStatusCode.NoContent);
        await AssertResultAsync("logout", new { rotated.RefreshToken }, HttpStatusCode.NoContent);
        await AssertRevokedAsync(rotated);
        await AssertAccountAsync(second);
    }

    [Fact]
    public async Task ExpiredRefreshTokenCannotCreateANewSession()
    {
        var session = await RegisterAndVerifyAsync();
        clock.Advance(TimeSpan.FromDays(31));
        await AssertResultAsync("refresh", new { session.RefreshToken }, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GoogleSignInLinksToVerifiedEmailAndKeepsThePassword()
    {
        var verified = await RegisterAndVerifyAsync();
        var linked = await StartSessionAsync("google", new { idToken = google.IdToken });
        var login = await StartSessionAsync("login", new { email = Email, password });
        Assert.Equal(verified.User.Id, linked.User.Id);
        Assert.Equal(verified.User.Id, login.User.Id);
        await AssertAccountAsync(linked);
    }

    [Fact]
    public async Task GoogleSignInClearsUnverifiedCredentialsAndPendingVerification()
    {
        await RegisterAsync();
        var code = mailbox.CodeFor(CodePurpose.VerifyEmail);
        var linked = await StartSessionAsync("google", new { idToken = google.IdToken });
        await AssertAccountAsync(linked);
        await AssertResultAsync("login", new { email = Email, password }, HttpStatusCode.Unauthorized);
        await AssertResultAsync("verify-email", new { email = Email, code }, HttpStatusCode.BadRequest, "invalid_code");
    }

    [Fact]
    public async Task GoogleRequiresAValidTokenAndRepeatedSignInUsesTheSameUser()
    {
        await AssertResultAsync("google", new { idToken = RandomNumberGenerator.GetHexString(64) },
            HttpStatusCode.Unauthorized, "invalid_google_token");
        var first = await StartSessionAsync("google", new { idToken = google.IdToken });
        var second = await StartSessionAsync("google", new { idToken = google.IdToken });
        Assert.Equal(first.User.Id, second.User.Id);
        Assert.Equal(Email, second.User.Email);
        await AssertAccountAsync(second);
    }

    private async Task RegisterAsync()
    {
        using var response = await client.PostAsJsonAsync("/api/v1/auth/register",
            new { email = Email, password, fullName = "Sinh Viên" });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.GetProperty("requiresEmailVerification").GetBoolean());
        Assert.False(body.TryGetProperty("accessToken", out _));
        Assert.False(body.TryGetProperty("refreshToken", out _));
    }

    private async Task<AuthResponse> RegisterAndVerifyAsync()
    {
        await RegisterAsync();
        return await StartSessionAsync("verify-email", new { email = Email, code = mailbox.CodeFor(CodePurpose.VerifyEmail) });
    }

    private async Task<AuthResponse> StartSessionAsync(string route, object body)
    {
        using var response = await client.PostAsJsonAsync("/api/v1/auth/" + route, body);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var session = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(session);
        Assert.False(string.IsNullOrWhiteSpace(session.RefreshToken));
        return session;
    }

    private async Task AssertResultAsync(string route, object body, HttpStatusCode status, string? problemCode = null)
    {
        using var response = await client.PostAsJsonAsync("/api/v1/auth/" + route, body);
        Assert.Equal(status, response.StatusCode);
        if (problemCode is null) return;
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(problemCode, problem.GetProperty("code").GetString());
    }

    private async Task AssertAccountAsync(AuthResponse session)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
        using var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(session.User.Id, (await response.Content.ReadFromJsonAsync<UserResponse>())!.Id);
    }

    private async Task AssertRevokedAsync(AuthResponse session)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
        using var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        await AssertResultAsync("refresh", new { session.RefreshToken }, HttpStatusCode.Unauthorized);
    }

    private sealed class TestClock : TimeProvider
    {
        private DateTimeOffset now = TimeProvider.System.GetUtcNow();
        public override DateTimeOffset GetUtcNow() => now;
        public void Advance(TimeSpan duration) => now += duration;
    }

    private sealed class TestMailbox : IIdentityEmailSender
    {
        private string? lastCode;
        private CodePurpose lastPurpose;
        public int Count { get; private set; }
        public bool Unavailable { get; set; }

        public Task SendCodeAsync(string email, string code, CodePurpose purpose, CancellationToken ct)
        {
            if (Unavailable)
                throw new IdentityUnavailableException("email_unavailable");
            Assert.Equal(Email, email);
            Assert.True(code.Length == 6 && code.All(char.IsAsciiDigit));
            Count++;
            lastCode = code;
            lastPurpose = purpose;
            return Task.CompletedTask;
        }

        public string CodeFor(CodePurpose purpose)
        {
            Assert.Equal(purpose, lastPurpose);
            Assert.NotNull(lastCode);
            return lastCode;
        }
    }

    private sealed class TestGoogleVerifier : IGoogleTokenVerifier
    {
        public string IdToken { get; } = RandomNumberGenerator.GetHexString(64);

        public Task<GoogleAccount?> VerifyAsync(string idToken, CancellationToken ct) =>
            Task.FromResult(idToken == IdToken ? new GoogleAccount("google-user", Email, "Sinh Viên") : null);
    }
}
