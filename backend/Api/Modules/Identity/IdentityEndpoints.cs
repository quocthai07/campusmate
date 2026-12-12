using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.HttpResults;

namespace CampusMate.Api.Modules.Identity;

public static class IdentityEndpoints
{
    public static IEndpointRouteBuilder MapIdentityEndpoints(this IEndpointRouteBuilder app)
    {
        // Refresh and logout authenticate with the device's refresh token, even after JWT expiry.
        var auth = app.MapGroup("/api/v1/auth").WithTags("Identity").AllowAnonymous();

        auth.MapPost("/register", async Task<Results<Created<RegistrationResponse>, ValidationProblem>> (
            RegisterRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            var response = await service.RegisterAsync(request, ct);
            return TypedResults.Created("/api/v1/auth/verify-email", response);
        });

        auth.MapPost("/login", async Task<Results<Ok<AuthResponse>, ValidationProblem, ProblemHttpResult>> (
            LoginRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            var response = await service.LoginAsync(request, ct);
            return response is null
                ? TypedResults.Problem(
                    detail: IdentityService.InvalidCredentialsMessage,
                    statusCode: StatusCodes.Status401Unauthorized,
                    extensions: new Dictionary<string, object?> { ["code"] = IdentityService.InvalidCredentialsCode })
                : TypedResults.Ok(response);
        });

        auth.MapPost("/verify-email", async Task<Results<Ok<AuthResponse>, ValidationProblem>> (
            VerifyEmailRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = IdentityValidation.ValidateCode(request.Email, request.Code);
            if (errors.Count > 0)
                return ValidationFailed(errors);
            return TypedResults.Ok(await service.VerifyEmailAsync(request, ct));
        });

        auth.MapPost("/resend-verification", async Task<Results<NoContent, ValidationProblem>> (
            EmailRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = IdentityValidation.ValidateEmail(request.Email);
            if (errors.Count > 0)
                return ValidationFailed(errors);
            await service.ResendVerificationAsync(request.Email!, ct);
            return TypedResults.NoContent();
        });

        auth.MapPost("/forgot-password", async Task<Results<NoContent, ValidationProblem>> (
            EmailRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = IdentityValidation.ValidateEmail(request.Email);
            if (errors.Count > 0)
                return ValidationFailed(errors);
            await service.ForgotPasswordAsync(request.Email!, ct);
            return TypedResults.NoContent();
        });

        auth.MapPost("/reset-password", async Task<Results<NoContent, ValidationProblem>> (
            ResetPasswordRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = IdentityValidation.ValidateCode(request.Email, request.Code);
            IdentityValidation.CheckNewPassword(request.NewPassword, "newPassword", errors);
            if (errors.Count > 0)
                return ValidationFailed(errors);
            await service.ResetPasswordAsync(request, ct);
            return TypedResults.NoContent();
        });

        auth.MapPost("/google", async (GoogleLoginRequest request, IdentityService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GoogleLoginAsync(request.IdToken, ct)));

        auth.MapPost("/refresh", async (RefreshTokenRequest request, IdentityService service, CancellationToken ct) =>
            TypedResults.Ok(await service.RefreshAsync(request.RefreshToken, ct)));

        auth.MapPost("/logout", async (RefreshTokenRequest request, IdentityService service, CancellationToken ct) =>
        {
            await service.LogoutAsync(request.RefreshToken, ct);
            return TypedResults.NoContent();
        });

        var account = app.MapGroup("/api/v1").WithTags("Identity").RequireAuthorization(CurrentUser.Policy);

        account.MapGet("/me", async (IdentityService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetCurrentUserAsync(ct)));

        return app;
    }

    private static ValidationProblem ValidationFailed(Dictionary<string, string[]> errors) =>
        TypedResults.ValidationProblem(
            errors,
            detail: "One or more fields are invalid.",
            extensions: new Dictionary<string, object?> { ["code"] = "validation_failed" });
}
