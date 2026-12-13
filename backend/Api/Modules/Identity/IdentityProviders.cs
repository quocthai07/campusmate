namespace CampusMate.Api.Modules.Identity;

public enum CodePurpose
{
    VerifyEmail,
    ResetPassword
}

public interface IIdentityEmailSender
{
    Task SendCodeAsync(string email, string code, CodePurpose purpose, CancellationToken ct);
}

public sealed record GoogleAccount(string Subject, string Email, string FullName);

public interface IGoogleTokenVerifier
{
    Task<GoogleAccount?> VerifyAsync(string idToken, CancellationToken ct);
}

public static class IdentityProviders
{
    public static IServiceCollection AddIdentityProviders(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<SmtpOptions>(configuration.GetSection("Smtp"));
        services.AddSingleton<IIdentityEmailSender, SmtpIdentityEmailSender>();
        services.AddSingleton<IGoogleTokenVerifier, GoogleTokenVerifier>();
        return services;
    }
}
