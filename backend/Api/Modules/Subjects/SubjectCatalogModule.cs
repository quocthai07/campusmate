using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Subjects;

public static class SubjectCatalogModule
{
    public static IServiceCollection AddSubjectCatalogModule(this IServiceCollection services)
    {
        services.AddScoped<SubjectCatalogService>();
        return services.AddScoped<ISubjectReader>(sp => sp.GetRequiredService<SubjectCatalogService>());
    }

    public static IEndpointRouteBuilder MapSubjectCatalogEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1").WithTags("Subjects").RequireAuthorization(CurrentUser.Policy);

        group.MapGet("/subjects", async (SubjectCatalogService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListSubjectsAsync(ct)));
        group.MapGet("/subjects/{id:guid}", async (Guid id, SubjectCatalogService service, CancellationToken ct) =>
            Found(await service.GetSubjectAsync(id, ct)));
        group.MapGet("/subjects/{id:guid}/deletion-impact",
            async (Guid id, SubjectCatalogService service, HttpContext context, CancellationToken ct) =>
            {
                context.Response.Headers.CacheControl = "no-store";
                var impact = await service.GetDeletionImpactAsync(id, ct);
                return Found(impact);
            });
        group.MapPost("/subjects", async Task<IResult> (SaveSubjectRequest input, SubjectCatalogService service, CancellationToken ct) =>
        {
            var errors = ValidateSubject(input);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            var subject = await service.CreateSubjectAsync(input, ct);
            return TypedResults.Created($"/api/v1/subjects/{subject.Id}", subject);
        });
        group.MapPut("/subjects/{id:guid}", async Task<IResult> (Guid id, SaveSubjectRequest input, SubjectCatalogService service, CancellationToken ct) =>
        {
            var errors = ValidateSubject(input);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            return Found(await service.UpdateSubjectAsync(id, input, ct));
        });
        group.MapDelete("/subjects/{id:guid}", async (Guid id, SubjectCatalogService service, CancellationToken ct) =>
            Deleted(await service.DeleteSubjectAsync(id, ct)));

        group.MapGet("/subjects/{subjectId:guid}/schedules", async (Guid subjectId, SubjectCatalogService service, CancellationToken ct) =>
            Found(await service.ListSchedulesAsync(subjectId, ct)));
        group.MapPost("/subjects/{subjectId:guid}/schedules", async Task<IResult> (Guid subjectId, SaveScheduleRequest input, SubjectCatalogService service, CancellationToken ct) =>
        {
            var errors = ValidateSchedule(input);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            var schedule = await service.CreateScheduleAsync(subjectId, input, ct);
            return schedule is null ? Missing() : TypedResults.Created($"/api/v1/schedules/{schedule.Id}", schedule);
        });
        group.MapGet("/schedules/{id:guid}", async (Guid id, SubjectCatalogService service, CancellationToken ct) =>
            Found(await service.GetScheduleAsync(id, ct)));
        group.MapPut("/schedules/{id:guid}", async Task<IResult> (Guid id, SaveScheduleRequest input, SubjectCatalogService service, CancellationToken ct) =>
        {
            var errors = ValidateSchedule(input);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            return Found(await service.UpdateScheduleAsync(id, input, ct));
        });
        group.MapDelete("/schedules/{id:guid}", async (Guid id, SubjectCatalogService service, CancellationToken ct) =>
            Deleted(await service.DeleteScheduleAsync(id, ct)));

        return endpoints;
    }

    private static IResult Found<T>(T? value) where T : class =>
        value is null ? Missing() : TypedResults.Ok(value);

    private static IResult Deleted(bool deleted) => deleted ? TypedResults.NoContent() : Missing();

    private static IResult Missing() => TypedResults.Problem(statusCode: StatusCodes.Status404NotFound);

    private static Dictionary<string, string[]> ValidateSubject(SaveSubjectRequest input)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Trim().Length > 100)
            errors["name"] = ["Nhập tên môn, tối đa 100 ký tự."];

        var color = input.Color?.Trim();
        if (color is null || color.Length != 7 || color[0] != '#' || !color[1..].All(Uri.IsHexDigit))
            errors["color"] = ["Nhập màu dạng #RRGGBB."];

        if (input.Code?.Trim().Length > 20) errors["code"] = ["Mã môn tối đa 20 ký tự."];
        if (input.Credits is <= 0) errors["credits"] = ["Số tín chỉ phải lớn hơn 0."];
        if (input.Lecturer?.Trim().Length > 100) errors["lecturer"] = ["Tên giảng viên tối đa 100 ký tự."];
        return errors;
    }

    private static Dictionary<string, string[]> ValidateSchedule(SaveScheduleRequest input)
    {
        var errors = new Dictionary<string, string[]>();
        if (!Enum.TryParse<DayOfWeek>(input.Weekday, out var weekday) || !Enum.IsDefined(weekday) || input.Weekday != weekday.ToString())
            errors["weekday"] = ["Chọn thứ trong tuần."];

        if (input.StartsOn is null) errors["startsOn"] = ["Nhập ngày bắt đầu."];
        if (input.EndsOn is null || input.EndsOn < input.StartsOn)
            errors["endsOn"] = ["Ngày kết thúc phải bằng hoặc sau ngày bắt đầu."];

        if (input.StartsAt is null) errors["startsAt"] = ["Nhập giờ bắt đầu."];
        if (input.EndsAt is null || input.EndsAt <= input.StartsAt)
            errors["endsAt"] = ["Giờ kết thúc phải sau giờ bắt đầu trong cùng ngày."];

        if (input.Room?.Trim().Length > 50) errors["room"] = ["Tên phòng tối đa 50 ký tự."];
        if (input.Mode is not ("inPerson" or "online")) errors["mode"] = ["Chọn hình thức học."];
        return errors;
    }
}
