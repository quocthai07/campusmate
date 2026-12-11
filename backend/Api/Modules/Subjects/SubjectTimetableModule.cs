using System.Globalization;
using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace CampusMate.Api.Modules.Subjects;

public static class SubjectTimetableModule
{
    public static IEndpointRouteBuilder MapSubjectTimetableEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1")
            .WithTags("Subjects")
            .RequireAuthorization(CurrentUser.Policy);

        group.MapGet("/sessions", GetSessionsAsync)
            .WithName("GetClassSessions")
            .WithSummary("List class sessions within an inclusive date range.")
            .Produces(StatusCodes.Status401Unauthorized);

        return endpoints;
    }

    private static async Task<Results<Ok<ClassSessionResponse[]>, ValidationProblem>> GetSessionsAsync(
        [FromQuery] string? from, [FromQuery] string? to, [FromQuery] string? includeVle, HttpRequest request,
        [FromServices] SubjectCatalogService service, CancellationToken cancellationToken)
    {
        if (request.Query[nameof(from)].Count != 1 || !TryReadDate(from, out var first))
            return InvalidQuery(nameof(from), "Provide one date in yyyy-MM-dd format.");

        if (request.Query[nameof(to)].Count != 1 || !TryReadDate(to, out var last))
            return InvalidQuery(nameof(to), "Provide one date in yyyy-MM-dd format.");

        if (last < first)
            return InvalidQuery(nameof(to), "The end date must be on or after the start date.");

        var showVle = false;
        if (request.Query[nameof(includeVle)].Count > 1 ||
            (includeVle is not null && !bool.TryParse(includeVle, out showVle)))
            return InvalidQuery(nameof(includeVle), "Provide true or false.");

        var sessions = await service.GetSessionsAsync(first, last, showVle, cancellationToken);
        return TypedResults.Ok(sessions.Select(item => new ClassSessionResponse(
            item.Session.ScheduleId, item.SubjectId, item.SubjectName, item.SubjectColor, item.Session.Date,
            item.Session.StartTime.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
            item.Session.EndTime.ToString("HH:mm:ss", CultureInfo.InvariantCulture), item.Room)).ToArray());
    }

    private static bool TryReadDate(string? value, out DateOnly date) =>
        DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out date);

    private static ValidationProblem InvalidQuery(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });
}
