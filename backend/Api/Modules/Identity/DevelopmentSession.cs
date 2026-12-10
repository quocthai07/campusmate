using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Identity;

internal static class DevelopmentSession
{
    public static async Task MapSubjectsPreviewSessionAsync(this WebApplication app)
    {
        if (!app.Environment.IsDevelopment() || !app.Configuration.GetValue<bool>("SubjectsPreview:Enabled"))
            return;

        const string email = "subjects-preview@campusmate.invalid";
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.Set<User>().SingleOrDefaultAsync(row => row.Email == email);
        if (user is null)
        {
            var hash = new PasswordHasher<string>().HashPassword(email, RandomNumberGenerator.GetHexString(64));
            user = User.Create(email, hash, "Subjects Preview", TimeProvider.System.GetUtcNow());
            db.Add(user);
            await db.SaveChangesAsync();
        }

        var accountId = user.Id;
        app.MapPost("/api/v1/dev/subjects-session", (HttpContext context) =>
        {
            var address = context.Connection.RemoteIpAddress;
            if (address is null || !IPAddress.IsLoopback(address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address)
                || context.Request.Host.Host is not ("localhost" or "127.0.0.1" or "[::1]"))
                return Results.NotFound();

            context.Response.Headers.CacheControl = "no-store";
            const string scheme = BearerTokenDefaults.AuthenticationScheme;
            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, accountId.ToString())], scheme);
            return Results.SignIn(new ClaimsPrincipal(identity), authenticationScheme: scheme);
        }).AllowAnonymous().ExcludeFromDescription();
    }
}
