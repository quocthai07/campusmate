using System.Text.Json.Serialization;
using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Tasks;

public sealed record CreateTaskRequest(
    string? Title,
    string? Description,
    string? Priority,
    Guid? SubjectId,
    DateOnly? PlannedDate,
    DateOnly? DueDate,
    TimeOnly? DueTime)
{
    public const int MaxTitleLength = 200;
    public const int MaxDescriptionLength = 2000;

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(Title))
            errors["title"] = [FieldErrorCodes.Required];
        else if (Title.Trim().Length > MaxTitleLength)
            errors["title"] = [FieldErrorCodes.TooLong];

        if (Description is not null && Description.Trim().Length > MaxDescriptionLength)
            errors["description"] = [FieldErrorCodes.TooLong];

        if (Priority is not null && !TaskEnums.TryParse<TaskPriority>(Priority, out _))
            errors["priority"] = [FieldErrorCodes.InvalidValue];

        return errors;
    }

    /// <summary>Mức ưu tiên đã đọc từ chuỗi; mặc định Medium khi không gửi. Gọi sau khi Validate() không có lỗi.</summary>
    public TaskPriority GetPriority() =>
        Priority is null ? TaskPriority.Medium : TaskEnums.Parse<TaskPriority>(Priority);
}

public sealed record TaskListQuery(DateOnly? Date, TaskItemStatus? Status, Guid? SubjectId);

public sealed record TaskResponse(
    Guid Id,
    string Title,
    string? Description,
    [property: JsonConverter(typeof(JsonStringEnumConverter<TaskPriority>))] TaskPriority Priority,
    Guid? SubjectId,
    DateOnly? PlannedDate,
    DateOnly? DueDate,
    TimeOnly? DueTime,
    int ProgressPercent,
    [property: JsonConverter(typeof(JsonStringEnumConverter<TaskItemStatus>))] TaskItemStatus Status,
    bool IsOverdue,
    DateTimeOffset? CompletedAt,
    DateTimeOffset CreatedAt);

/// <summary>Đọc enum từ chuỗi tên ("High", "completed"), không nhận số ("2").</summary>
public static class TaskEnums
{
    public static bool TryParse<TEnum>(string? value, out TEnum result) where TEnum : struct, Enum
    {
        result = default;
        return !string.IsNullOrWhiteSpace(value)
            && char.IsLetter(value.Trim()[0])
            && Enum.TryParse(value.Trim(), ignoreCase: true, out result)
            && Enum.IsDefined(result);
    }

    public static TEnum Parse<TEnum>(string value) where TEnum : struct, Enum =>
        TryParse<TEnum>(value, out var result)
            ? result
            : throw new DomainException("invalid_value", $"'{value}' is not a valid {typeof(TEnum).Name}.");
}
