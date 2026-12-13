using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace CampusMate.Api.Modules.Identity;

internal sealed class GoogleTokenVerifier(IConfiguration configuration) : IGoogleTokenVerifier
{
    private readonly string? _clientId = configuration["Google:WebClientId"]?.Trim();
    private readonly JsonWebTokenHandler _handler = new() { MapInboundClaims = false };
    private readonly ConfigurationManager<OpenIdConnectConfiguration> _metadata = new(
        "https://accounts.google.com/.well-known/openid-configuration",
        new OpenIdConnectConfigurationRetriever());

    public async Task<GoogleAccount?> VerifyAsync(string idToken, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_clientId))
            throw new IdentityUnavailableException("google_unavailable");
        if (string.IsNullOrWhiteSpace(idToken) || idToken.Length > 16384 || !_handler.CanReadToken(idToken))
            return null;

        // Distinguish unavailable signing keys from bad credentials. The manager caches keys
        // and handles key rotation for subsequent token validations.
        try
        {
            await _metadata.GetConfigurationAsync(ct).WaitAsync(TimeSpan.FromSeconds(10), ct);
        }
        catch (Exception ex) when (!ct.IsCancellationRequested &&
            ex is InvalidOperationException or HttpRequestException or TimeoutException or OperationCanceledException)
        {
            throw new IdentityUnavailableException("google_unavailable");
        }

        var validation = await _handler.ValidateTokenAsync(idToken, new TokenValidationParameters
        {
            ConfigurationManager = _metadata,
            ValidIssuers = ["https://accounts.google.com", "accounts.google.com"],
            ValidAudience = _clientId,
            IgnoreTrailingSlashWhenValidatingAudience = false,
            ValidAlgorithms = [SecurityAlgorithms.RsaSha256],
            ValidateIssuerSigningKey = true,
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            RequireSignedTokens = true,
            RequireExpirationTime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            LogTokenId = false,
            LogValidationExceptions = false
        }).WaitAsync(ct);
        if (!validation.IsValid)
            return null;

        var claims = validation.ClaimsIdentity;
        var subject = claims.FindFirst("sub")?.Value;
        var email = claims.FindFirst("email")?.Value;
        if (string.IsNullOrWhiteSpace(subject) || subject.Length > 255 ||
            string.IsNullOrWhiteSpace(email) || email.Length > RegisterRequest.MaxEmailLength ||
            !IdentityValidation.IsValidEmail(email) ||
            !bool.TryParse(claims.FindFirst("email_verified")?.Value, out var verified) || !verified)
            return null;

        // Only Gmail and Workspace emails are authoritative for automatic account linking.
        if (!email.EndsWith("@gmail.com", StringComparison.OrdinalIgnoreCase) &&
            string.IsNullOrWhiteSpace(claims.FindFirst("hd")?.Value))
            return null;

        var name = claims.FindFirst("name")?.Value.Trim();
        if (string.IsNullOrWhiteSpace(name) || name.Length > RegisterRequest.MaxFullNameLength)
            name = "Sinh viên";
        return new GoogleAccount(subject, User.NormalizeEmail(email), name);
    }
}
