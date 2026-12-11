using System.ComponentModel.DataAnnotations;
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

        group.MapPut("/focus-settings", async Task<Results<Ok<FocusSettingsResponse>, ValidationProblem>> (UpdateFocusSettingsRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            var errors = Validate(request);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            return TypedResults.Ok(await service.UpdateSettingsAsync(UserId(user), request, ct));
        });

        group.MapGet("/pomodoro-sessions", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetSessionsAsync(UserId(user), ct)));

        group.MapPost("/pomodoro-sessions", async Task<Results<Created<RecordFocusSessionResponse>, ValidationProblem>> (RecordFocusSessionRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            var errors = Validate(request);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            var result = await service.RecordSessionAsync(UserId(user), request, ct);
            return TypedResults.Created($"/api/v1/pomodoro-sessions/{result.Session.Id}", result);
        });

        group.MapGet("/points", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetPointsAsync(UserId(user), ct)));

        group.MapGet("/rewards", async (ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetRewardsAsync(UserId(user), ct)));

        group.MapPost("/rewards", async Task<Results<Created<RewardResponse>, ValidationProblem>> (SaveRewardRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            var errors = Validate(request);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            var reward = await service.CreateRewardAsync(UserId(user), request, ct);
            return TypedResults.Created($"/api/v1/rewards/{reward.Id}", reward);
        });

        group.MapPut("/rewards/{id:guid}", async Task<Results<Ok<RewardResponse>, NotFound, ValidationProblem>> (Guid id, SaveRewardRequest request, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            var errors = Validate(request);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            try
            {
                return await service.UpdateRewardAsync(UserId(user), id, request, ct) is { } reward
                    ? TypedResults.Ok(reward)
                    : TypedResults.NotFound();
            }
            catch (ValidationException e)
            {
                return Rejected("requiredPoints", e);
            }
        });

        group.MapDelete("/rewards/{id:guid}", async Task<Results<NoContent, NotFound>> (Guid id, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
            await service.DeleteRewardAsync(UserId(user), id, ct)
                ? TypedResults.NoContent()
                : TypedResults.NotFound());

        group.MapPost("/rewards/{id:guid}/claim", async Task<Results<Ok<RewardResponse>, NotFound, ValidationProblem>> (Guid id, ClaimsPrincipal user, FocusService service, CancellationToken ct) =>
        {
            try
            {
                return await service.ClaimRewardAsync(UserId(user), id, ct) is { } reward
                    ? TypedResults.Ok(reward)
                    : TypedResults.NotFound();
            }
            catch (ValidationException e)
            {
                return Rejected("requiredPoints", e);
            }
        });

        return app;
    }

    private static Guid UserId(ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static Dictionary<string, string[]> Validate(UpdateFocusSettingsRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        CheckLimits(errors, "focusMinutes", request.FocusMinutes, "pointsPerSession", request.PointsPerSession);
        return errors;
    }

    private static Dictionary<string, string[]> Validate(RecordFocusSessionRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (request.Id == Guid.Empty) errors["id"] = ["Thiếu mã phiên do ứng dụng sinh."];
        CheckLimits(errors, "minutes", request.Minutes, "points", request.Points);
        if (request.EndedAt - request.StartedAt < TimeSpan.FromMinutes(request.Minutes))
            errors["endedAt"] = ["Phiên chưa chạy hết thời lượng nên không được tính điểm."];
        return errors;
    }

    private static Dictionary<string, string[]> Validate(SaveRewardRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > Reward.NameMaxLength)
            errors["name"] = [$"Nhập tên phần thưởng, tối đa {Reward.NameMaxLength} ký tự."];
        if (request.RequiredPoints <= 0) errors["requiredPoints"] = ["Số điểm cần đạt phải lớn hơn 0."];
        return errors;
    }

    private static void CheckLimits(Dictionary<string, string[]> errors, string minutesKey, int minutes, string pointsKey, int points)
    {
        if (minutes is < FocusSettings.MinFocusMinutes or > FocusSettings.MaxFocusMinutes)
            errors[minutesKey] = [$"Thời lượng tập trung từ {FocusSettings.MinFocusMinutes} đến {FocusSettings.MaxFocusMinutes} phút."];
        if (points is < FocusSettings.MinPointsPerSession or > FocusSettings.MaxPointsPerSession)
            errors[pointsKey] = [$"Số điểm mỗi phiên từ {FocusSettings.MinPointsPerSession} đến {FocusSettings.MaxPointsPerSession}."];
    }

    private static ValidationProblem Rejected(string key, ValidationException e) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [key] = [e.Message] });
}
