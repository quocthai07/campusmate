using System.Security.Claims;
using Microsoft.AspNetCore.Http.HttpResults;

namespace CampusMate.Api.Modules.Focus;

public static class FocusModule
{
    public static IServiceCollection AddFocusModule(this IServiceCollection services) =>
        services.AddScoped<IFocusService, FocusService>();

    public static IEndpointRouteBuilder MapFocusEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/focus").WithTags("Focus").RequireAuthorization();

        group.MapGet("/settings", async (ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSettingsAsync(UserId(user), ct)));

        group.MapPut("/settings", async (UpdateFocusSettingsRequest request, ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.UpdateSettingsAsync(UserId(user), request, ct)));

        group.MapPost("/sessions", async (RecordFocusSessionRequest request, ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.RecordSessionAsync(UserId(user), request, ct)));

        group.MapGet("/sessions", async (ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSessionsAsync(UserId(user), ct)));

        group.MapGet("/points", async (ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetPointsAsync(UserId(user), ct)));

        group.MapGet("/rewards", async (ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetRewardsAsync(UserId(user), ct)));

        group.MapPost("/rewards", async (SaveFocusRewardRequest request, ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
        {
            var reward = await service.CreateRewardAsync(UserId(user), request, ct);
            return TypedResults.Created($"/api/focus/rewards/{reward.Id}", reward);
        });

        group.MapPut("/rewards/{id:guid}", async Task<Results<Ok<FocusRewardResponse>, NotFound>> (Guid id, SaveFocusRewardRequest request, ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            await service.UpdateRewardAsync(UserId(user), id, request, ct) is { } reward
                ? TypedResults.Ok(reward)
                : TypedResults.NotFound());

        group.MapDelete("/rewards/{id:guid}", async Task<Results<NoContent, NotFound>> (Guid id, ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
            await service.DeleteRewardAsync(UserId(user), id, ct)
                ? TypedResults.NoContent()
                : TypedResults.NotFound());

        group.MapPost("/rewards/{id:guid}/claim", async Task<Results<Ok<FocusRewardResponse>, NotFound, Conflict<string>>> (Guid id, ClaimsPrincipal user, IFocusService service, CancellationToken ct) =>
        {
            var result = await service.ClaimRewardAsync(UserId(user), id, ct);
            return result.Status switch
            {
                ClaimRewardStatus.Claimed => TypedResults.Ok(result.Reward!),
                ClaimRewardStatus.NotEnoughPoints => TypedResults.Conflict("Not enough points"),
                _ => TypedResults.NotFound()
            };
        });

        return app;
    }

    private static Guid UserId(ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
