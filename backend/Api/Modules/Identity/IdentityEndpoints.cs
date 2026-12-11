using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.HttpResults;

namespace CampusMate.Api.Modules.Identity;

public static class IdentityEndpoints
{
    public static IEndpointRouteBuilder MapIdentityEndpoints(this IEndpointRouteBuilder app)
    {
        // R-13: chỉ /auth/register và /auth/login không cần đăng nhập.
        var auth = app.MapGroup("/api/v1/auth").WithTags("Identity").AllowAnonymous();

        auth.MapPost("/register", async Task<Results<Created<AuthResponse>, ValidationProblem>> (
            RegisterRequest request, IdentityService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            var response = await service.RegisterAsync(request, ct);
            return TypedResults.Created("/api/v1/me", response);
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
