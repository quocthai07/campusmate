using CampusMate.Api.Common;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace CampusMate.Api.Modules.Identity;

public static class IdentityModule
{
    public static IServiceCollection AddIdentityModule(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddIdentityProviders(configuration);
        services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
        services.AddSingleton<JwtTokenIssuer>();
        services.AddScoped<ICurrentAccountTimeZone, AccountTimeZone>();
        services.AddScoped<IdentityService>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((bearer, jwtOptions) =>
            {
                var jwt = jwtOptions.Value;
                bearer.IncludeErrorDetails = false;
                bearer.Events.OnTokenValidated = async context =>
                {
                    var userId = CurrentUser.GetId(context.Principal);
                    if (userId is null || !Guid.TryParse(context.Principal?.FindFirst("session_id")?.Value, out var sessionId))
                    {
                        context.Fail("Invalid session.");
                        return;
                    }

                    // A reset or logout invalidates even a JWT that has not expired yet.
                    var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                    var active = await db.Set<User>().AnyAsync(user =>
                        user.Id == userId && user.Sessions.Any(session => session.Id == sessionId),
                        context.HttpContext.RequestAborted);
                    if (!active)
                        context.Fail("Session revoked.");
                };
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = JwtTokenIssuer.CreateSigningKey(jwt.SigningKey),
                    ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
            });

        return services;
    }
}
