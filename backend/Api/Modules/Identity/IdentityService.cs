using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using CampusMate.Api.Common;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace CampusMate.Api.Modules.Identity;

public sealed class IdentityUnavailableException(string code)
    : DomainException(code, "The identity provider is temporarily unavailable.");

public sealed class IdentityService(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    JwtTokenIssuer tokenIssuer,
    ICurrentUser currentUser,
    IIdentityEmailSender mail,
    IGoogleTokenVerifier google,
    IOptions<JwtOptions> jwt,
    TimeProvider timeProvider)
{
    public const string InvalidCredentialsCode = "invalid_credentials";
    public const string InvalidCredentialsMessage = "Invalid email or password.";

    private static readonly Lazy<string> DummyPasswordHash =
        new(() => new PasswordHasher<User>().HashPassword(null!, "campusmate-dummy-password"));

    public async Task<RegistrationResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var email = User.NormalizeEmail(request.Email!);
        if (await db.Set<User>().AnyAsync(user => user.Email == email, ct))
            throw EmailTaken();

        var passwordHash = passwordHasher.HashPassword(null!, request.Password!);
        var user = User.Create(email, passwordHash, request.FullName!, timeProvider.GetUtcNow());
        db.Add(user);
        await SendCodeAsync(user, CodePurpose.VerifyEmail, ct);
        return new RegistrationResponse(email, true);
    }

    public async Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var user = await FindByEmailAsync(request.Email!, ct);
        if (user?.PasswordHash is null)
        {
            passwordHasher.VerifyHashedPassword(null!, DummyPasswordHash.Value, request.Password!);
            return null;
        }

        var now = timeProvider.GetUtcNow();
        if (user.LockedUntil > now)
            throw RateLimited();

        if (passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password!) ==
            PasswordVerificationResult.Failed)
        {
            user.RecordFailedLogin(now);
            await SaveAsync(ct);
            if (user.LockedUntil > now)
                throw RateLimited();
            return null;
        }

        return await SignInAsync(user, ct);
    }

    public async Task ResendVerificationAsync(string email, CancellationToken ct)
    {
        var user = await FindByEmailAsync(email, ct);
        if (user is null || user.EmailVerified)
            return;
        if (user.Challenge?.CanResend(timeProvider.GetUtcNow()) == false)
            throw RateLimited();
        await SendCodeAsync(user, CodePurpose.VerifyEmail, ct);
    }

    public async Task<AuthResponse> VerifyEmailAsync(VerifyEmailRequest request, CancellationToken ct)
    {
        var user = await VerifyCodeAsync(request.Email!, request.Code!, CodePurpose.VerifyEmail, ct);
        return await SignInAsync(user, ct);
    }

    public async Task ForgotPasswordAsync(string email, CancellationToken ct)
    {
        var user = await FindByEmailAsync(email, ct);
        if (user is null || user.Challenge?.CanResend(timeProvider.GetUtcNow()) == false)
            return;
        await SendCodeAsync(user, CodePurpose.ResetPassword, ct);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct)
    {
        var user = await VerifyCodeAsync(request.Email!, request.Code!, CodePurpose.ResetPassword, ct);
        user.ResetPassword(passwordHasher.HashPassword(user, request.NewPassword!));
        await SaveAsync(ct);
    }

    public async Task<AuthResponse> GoogleLoginAsync(string? idToken, CancellationToken ct)
    {
        var account = string.IsNullOrWhiteSpace(idToken) ? null : await google.VerifyAsync(idToken, ct);
        if (account is null)
            throw new DomainException("invalid_google_token", "Invalid Google ID token.");

        // A returning Google user is identified by sub, even after an email change.
        var user = await db.Set<User>().SingleOrDefaultAsync(u => u.GoogleSubject == account.Subject, ct);
        if (user is null)
        {
            user = await FindByEmailAsync(account.Email, ct);
            if (user is null)
            {
                user = User.CreateFromGoogle(account, timeProvider.GetUtcNow());
                db.Add(user);
            }
            else
            {
                user.LinkGoogle(account);
            }
        }
        return await SignInAsync(user, ct);
    }

    public async Task<AuthResponse> RefreshAsync(string? refreshToken, CancellationToken ct)
    {
        var (user, session) = await FindSessionAsync(refreshToken, ct);
        if (user is null || session is null || session.ExpiresAt <= timeProvider.GetUtcNow())
            throw InvalidRefreshToken();

        var replacement = NewRefreshToken();
        session.Rotate(HashToken(replacement));
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // The previous hash is a concurrency token. Only one refresh can succeed.
            throw InvalidRefreshToken();
        }
        return CreateAuthResponse(user, session, replacement);
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken ct)
    {
        var (user, session) = await FindSessionAsync(refreshToken, ct);
        if (user is null || session is null)
            return;
        user.SignOut(session);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // The same token was already consumed or revoked.
        }
    }

    public async Task<UserResponse> GetCurrentUserAsync(CancellationToken ct)
    {
        var userId = currentUser.RequiredId;
        return await db.Set<User>()
                   .Where(user => user.Id == userId)
                   .Select(user => new UserResponse(user.Id, user.Email, user.FullName, user.TimeZoneId))
                   .SingleOrDefaultAsync(ct)
               ?? throw new NotFoundException("account_not_found", "Account not found.");
    }

    private Task<User?> FindByEmailAsync(string email, CancellationToken ct)
    {
        var normalized = User.NormalizeEmail(email);
        return db.Set<User>().SingleOrDefaultAsync(u => u.Email == normalized, ct);
    }

    private async Task SendCodeAsync(User user, CodePurpose purpose, CancellationToken ct)
    {
        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6", CultureInfo.InvariantCulture);
        user.IssueChallenge(purpose, CodeDigest(user.Id, purpose, code), timeProvider.GetUtcNow());

        // Roll back registration or restore the previous challenge if SMTP fails.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await SaveAsync(ct);
        await mail.SendCodeAsync(user.Email, code, purpose, ct);
        await transaction.CommitAsync(ct);
    }

    private async Task<User> VerifyCodeAsync(string email, string code, CodePurpose purpose, CancellationToken ct)
    {
        var user = await FindByEmailAsync(email, ct);
        if (user is null || !user.TryVerifyCode(purpose, CodeDigest(user.Id, purpose, code), timeProvider.GetUtcNow()))
        {
            if (user is not null)
                await SaveAsync(ct);
            throw new DomainException("invalid_code", "The code is invalid or expired.");
        }
        // Persist consumption and the resulting session or password in one SaveChanges call.
        return user;
    }

    private byte[] CodeDigest(Guid userId, CodePurpose purpose, string code) =>
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(jwt.Value.SigningKey),
            Encoding.UTF8.GetBytes($"CampusMate:OTP:{userId:N}:{purpose}:{code}"));

    private static string NewRefreshToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    private static string HashToken(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private async Task<(User? User, LoginSession? Session)> FindSessionAsync(string? token, CancellationToken ct)
    {
        if (token is not { Length: 64 })
            return (null, null);
        var hash = HashToken(token);
        var user = await db.Set<User>().SingleOrDefaultAsync(u => u.Sessions.Any(s => s.RefreshTokenHash == hash), ct);
        return (user, user?.Sessions.SingleOrDefault(s => s.RefreshTokenHash == hash));
    }

    private async Task<AuthResponse> SignInAsync(User user, CancellationToken ct)
    {
        var refreshToken = NewRefreshToken();
        var now = timeProvider.GetUtcNow();
        var session = user.StartSession(HashToken(refreshToken), now, now.AddDays(jwt.Value.RefreshDays));
        await SaveAsync(ct);
        return CreateAuthResponse(user, session, refreshToken);
    }

    private AuthResponse CreateAuthResponse(User user, LoginSession session, string refreshToken)
    {
        var token = tokenIssuer.Issue(user, session);
        return new AuthResponse(token.AccessToken, "Bearer", token.ExpiresAt,
            new UserResponse(user.Id, user.Email, user.FullName, user.TimeZoneId), refreshToken, session.ExpiresAt);
    }

    private async Task SaveAsync(CancellationToken ct)
    {
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("identity_changed", "The account changed. Please retry.");
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw EmailTaken();
        }
    }

    private static ConflictException EmailTaken() =>
        new("email_taken", "An account with this email already exists.");

    private static DomainException RateLimited() =>
        new("rate_limited", "Too many attempts. Please try again later.");

    private static DomainException InvalidRefreshToken() =>
        new("invalid_refresh_token", "The session is no longer valid.");
}
