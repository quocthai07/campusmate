using System.Security.Claims;
using Microsoft.AspNetCore.Http.HttpResults;

namespace CampusMate.Api.Modules.Focus;

public static class FocusEndpoints
{
    public static IEndpointRouteBuilder MapFocusEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1").WithTags("Focus").RequireAuthorization();

        group.MapGet("/focus-settings", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSettingsAsync(UserId(user), ct)));

        group.MapPut("/focus-settings", async (UpdateFocusSettingsRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.UpdateSettingsAsync(UserId(user), request, ct)));

        group.MapGet("/pomodoro-sessions", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSessionsAsync(UserId(user), ct)));

        group.MapPost("/pomodoro-sessions", async (RecordFocusSessionRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            var result = await service.RecordSessionAsync(UserId(user), request, ct);
            return TypedResults.Created($"/api/v1/pomodoro-sessions/{result.Session.Id}", result);
        });

        group.MapGet("/points", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetPointsAsync(UserId(user), ct)));

        group.MapGet("/rewards", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetRewardsAsync(UserId(user), ct)));

        group.MapPost("/rewards", async (SaveRewardRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            var reward = await service.CreateRewardAsync(UserId(user), request, ct);
            return TypedResults.Created($"/api/v1/rewards/{reward.Id}", reward);
        });

        group.MapPut("/rewards/{id:guid}", async Task<Results<Ok<RewardResponse>, NotFound>> (Guid id, SaveRewardRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            await service.UpdateRewardAsync(UserId(user), id, request, ct) is { } reward
                ? TypedResults.Ok(reward)
                : TypedResults.NotFound());

        group.MapDelete("/rewards/{id:guid}", async Task<Results<NoContent, NotFound>> (Guid id, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            await service.DeleteRewardAsync(UserId(user), id, ct)
                ? TypedResults.NoContent()
                : TypedResults.NotFound());

        group.MapPost("/rewards/{id:guid}/claim", async Task<Results<Ok<RewardResponse>, NotFound>> (Guid id, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            await service.ClaimRewardAsync(UserId(user), id, ct) is { } reward
                ? TypedResults.Ok(reward)
                : TypedResults.NotFound());

        return app;
    }

    private static Guid UserId(ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
