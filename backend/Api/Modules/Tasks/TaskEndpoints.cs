using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.HttpResults;

namespace CampusMate.Api.Modules.Tasks;

public static class TaskEndpoints
{
    public static IEndpointRouteBuilder MapTaskEndpoints(this IEndpointRouteBuilder app)
    {
        var tasks = app.MapGroup("/api/v1/tasks").WithTags("Tasks").RequireAuthorization(CurrentUser.Policy);

        tasks.MapPost("/", async Task<Results<Created<TaskResponse>, ValidationProblem>> (
            CreateTaskRequest request, TaskService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            var task = await service.CreateAsync(request, ct);
            return TypedResults.Created($"/api/v1/tasks/{task.Id}", task);
        });

        tasks.MapGet("/", async Task<Results<Ok<IReadOnlyList<TaskResponse>>, ValidationProblem>> (
            DateOnly? date, string? status, Guid? subjectId, TaskService service, CancellationToken ct) =>
        {
            TaskItemStatus? parsedStatus = null;
            if (status is not null)
            {
                if (!TaskEnums.TryParse<TaskItemStatus>(status, out var value))
                    return ValidationFailed(new() { ["status"] = [FieldErrorCodes.InvalidValue] });
                parsedStatus = value;
            }

            return TypedResults.Ok(await service.ListAsync(new TaskListQuery(date, parsedStatus, subjectId), ct));
        });

        tasks.MapGet("/{id:guid}", async (Guid id, TaskService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetAsync(id, ct)));

        // TD-04: tiến độ theo môn. Ràng buộc :guid ở các route khác nên "/progress" không bị nhầm thành id.
        tasks.MapGet("/progress", async (TaskService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetProgressBySubjectAsync(ct)));

        tasks.MapPut("/{id:guid}", async Task<Results<Ok<TaskResponse>, ValidationProblem>> (
            Guid id, UpdateTaskRequest request, TaskService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            return TypedResults.Ok(await service.UpdateAsync(id, request, ct));
        });

        tasks.MapDelete("/{id:guid}", async (Guid id, TaskService service, CancellationToken ct) =>
        {
            await service.DeleteAsync(id, ct);
            return TypedResults.NoContent();
        });

        tasks.MapPut("/{id:guid}/progress", async Task<Results<Ok<TaskResponse>, ValidationProblem>> (
            Guid id, UpdateProgressRequest request, TaskService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            return TypedResults.Ok(await service.SetProgressAsync(id, request.ProgressPercent!.Value, ct));
        });

        tasks.MapPost("/{id:guid}/complete", async (Guid id, TaskService service, CancellationToken ct) =>
            TypedResults.Ok(await service.CompleteAsync(id, ct)));

        tasks.MapPost("/{id:guid}/reopen", async (Guid id, TaskService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ReopenAsync(id, ct)));

        return app;
    }

    private static ValidationProblem ValidationFailed(Dictionary<string, string[]> errors) =>
        TypedResults.ValidationProblem(
            errors,
            detail: "One or more fields are invalid.",
            extensions: new Dictionary<string, object?> { ["code"] = "validation_failed" });
}
