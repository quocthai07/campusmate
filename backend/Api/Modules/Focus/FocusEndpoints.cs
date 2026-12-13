using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.HttpResults;

namespace CampusMate.Api.Modules.Focus;

public static class FocusEndpoints
{
    public static IEndpointRouteBuilder MapFocusEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1").WithTags("Focus").RequireAuthorization(CurrentUser.Policy);

        group.MapGet("/focus-settings", async (ICurrentUser user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSettingsAsync(user.RequiredId, ct)));

        group.MapPut("/focus-settings", async Task<Results<Ok<FocusSettingsResponse>, ValidationProblem>> (UpdateFocusSettingsRequest request, ICurrentUser user, FocusService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0) return ValidationFailed(errors);
            return TypedResults.Ok(await service.UpdateSettingsAsync(user.RequiredId, request, ct));
        });

        group.MapGet("/pomodoro-sessions", async (ICurrentUser user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSessionsAsync(user.RequiredId, ct)));

        group.MapPost("/pomodoro-sessions", async Task<Results<Created<RecordFocusSessionResponse>, ValidationProblem>> (RecordFocusSessionRequest request, ICurrentUser user, FocusService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0) return ValidationFailed(errors);
            var result = await service.RecordSessionAsync(user.RequiredId, request, ct);
            return TypedResults.Created($"/api/v1/pomodoro-sessions/{result.Session.Id}", result);
        });

        group.MapGet("/points", async (ICurrentUser user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetPointsAsync(user.RequiredId, ct)));

        group.MapGet("/rewards", async (ICurrentUser user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetRewardsAsync(user.RequiredId, ct)));

        group.MapPost("/rewards", async Task<Results<Created<RewardResponse>, ValidationProblem>> (SaveRewardRequest request, ICurrentUser user, FocusService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0) return ValidationFailed(errors);
            var reward = await service.CreateRewardAsync(user.RequiredId, request, ct);
            return TypedResults.Created($"/api/v1/rewards/{reward.Id}", reward);
        });

        group.MapPut("/rewards/{id:guid}", async Task<Results<Ok<RewardResponse>, ValidationProblem>> (Guid id, SaveRewardRequest request, ICurrentUser user, FocusService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0) return ValidationFailed(errors);
            return TypedResults.Ok(await service.UpdateRewardAsync(user.RequiredId, id, request, ct));
        });

        group.MapDelete("/rewards/{id:guid}", async (Guid id, ICurrentUser user, FocusService service, CancellationToken ct) =>
        {
            await service.DeleteRewardAsync(user.RequiredId, id, ct);
            return TypedResults.NoContent();
        });

        group.MapPost("/rewards/{id:guid}/claim", async (Guid id, ICurrentUser user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ClaimRewardAsync(user.RequiredId, id, ct)));

        return app;
    }

    private static ValidationProblem ValidationFailed(Dictionary<string, string[]> errors) =>
        TypedResults.ValidationProblem(
            errors,
            detail: "One or more fields are invalid.",
            extensions: new Dictionary<string, object?> { ["code"] = "validation_failed" });
}
