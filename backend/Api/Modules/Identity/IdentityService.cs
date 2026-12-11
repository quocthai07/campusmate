using CampusMate.Api.Common;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CampusMate.Api.Modules.Identity;

public sealed class IdentityService(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    JwtTokenIssuer tokenIssuer,
    ICurrentUser currentUser,
    TimeProvider timeProvider)
{
    public const string InvalidCredentialsCode = "invalid_credentials";
    public const string InvalidCredentialsMessage = "Invalid email or password.";
    private const string EmailTakenCode = "email_taken";
    private const string EmailTakenMessage = "An account with this email already exists.";

    // Băm sẵn một mật khẩu giả để khi email không tồn tại vẫn tốn thời gian như khi sai mật khẩu.
    private static readonly Lazy<string> DummyPasswordHash =
        new(() => new PasswordHasher<User>().HashPassword(null!, "campusmate-dummy-password"));

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
    {
        var email = User.NormalizeEmail(request.Email!);

        if (await db.Set<User>().AnyAsync(user => user.Email == email, cancellationToken))
            throw new ConflictException(EmailTakenCode, EmailTakenMessage);

        // PasswordHasher mặc định không dùng tham số user khi băm.
        var passwordHash = passwordHasher.HashPassword(null!, request.Password!);
        var user = User.Create(email, passwordHash, request.FullName!, timeProvider.GetUtcNow());
        db.Add(user);

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Hai request đăng ký cùng email chạy cùng lúc: unique index của database chặn bản thứ hai.
            throw new ConflictException(EmailTakenCode, EmailTakenMessage);
        }

        return CreateAuthResponse(user);
    }

    /// <returns>null khi email hoặc mật khẩu sai; endpoint trả 401 với cùng một câu (R-31).</returns>
    public async Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var email = User.NormalizeEmail(request.Email!);
        var user = await db.Set<User>()
            .AsNoTracking()
            .SingleOrDefaultAsync(row => row.Email == email, cancellationToken);

        if (user is null)
        {
            passwordHasher.VerifyHashedPassword(null!, DummyPasswordHash.Value, request.Password!);
            return null;
        }

        var result = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password!);
        return result == PasswordVerificationResult.Failed ? null : CreateAuthResponse(user);
    }

    public async Task<UserResponse> GetCurrentUserAsync(CancellationToken cancellationToken)
    {
        var userId = currentUser.RequiredId;
        return await db.Set<User>()
                   .Where(user => user.Id == userId)
                   .Select(user => new UserResponse(user.Id, user.Email, user.FullName, user.TimeZoneId))
                   .SingleOrDefaultAsync(cancellationToken)
               ?? throw new NotFoundException("account_not_found", "Account not found.");
    }

    private AuthResponse CreateAuthResponse(User user)
    {
        var token = tokenIssuer.Issue(user);
        return new AuthResponse(
            token.AccessToken,
            "Bearer",
            token.ExpiresAt,
            new UserResponse(user.Id, user.Email, user.FullName, user.TimeZoneId));
    }
}
