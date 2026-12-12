using System.Globalization;
using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace CampusMate.Api.Modules.Reminders;

public static class ReminderModule
{
    private const int MaxDays = 14;

    public static IServiceCollection AddReminderModule(this IServiceCollection services) =>
        services.AddScoped<ReminderService>();

    public static IEndpointRouteBuilder MapReminderEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1")
            .WithTags("Reminders")
            .RequireAuthorization(CurrentUser.Policy);

        group.MapGet("/reminders", GetRemindersAsync)
            .WithName("GetReminders")
            .WithSummary("List upcoming local notification triggers for the current account.")
            .Produces(StatusCodes.Status401Unauthorized);

        return app;
    }

    private static async Task<Results<Ok<ReminderResponse[]>, ValidationProblem>> GetRemindersAsync(
        [FromQuery] string? days, HttpContext context, ReminderService service, CancellationToken cancellationToken)
    {
        var windowDays = MaxDays;
        if (context.Request.Query.TryGetValue(nameof(days), out var values) &&
            (values.Count != 1 ||
             !int.TryParse(days, NumberStyles.None, CultureInfo.InvariantCulture, out windowDays) ||
             windowDays is < 1 or > MaxDays))
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                [nameof(days)] = [$"Provide one whole number between 1 and {MaxDays}."]
            });
        }

        context.Response.Headers.CacheControl = "no-store";
        return TypedResults.Ok(await service.GetRemindersAsync(windowDays, cancellationToken));
    }
}
