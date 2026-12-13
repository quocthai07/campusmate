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
    public const int MaxTitleLength = TaskInput.MaxTitleLength;
    public const int MaxDescriptionLength = TaskInput.MaxDescriptionLength;

    public Dictionary<string, string[]> Validate() => TaskInput.Validate(Title, Description, Priority);

    /// <summary>Mức ưu tiên đã đọc từ chuỗi; mặc định Medium khi không gửi. Gọi sau khi Validate() không có lỗi.</summary>
    public TaskPriority GetPriority() => TaskInput.ParsePriority(Priority);
}

/// <summary>Sửa công việc: gửi lại đủ các trường như khi tạo; trường để trống sẽ bị xóa giá trị.</summary>
public sealed record UpdateTaskRequest(
    string? Title,
    string? Description,
    string? Priority,
    Guid? SubjectId,
    DateOnly? PlannedDate,
    DateOnly? DueDate,
    TimeOnly? DueTime)
{
    public Dictionary<string, string[]> Validate() => TaskInput.Validate(Title, Description, Priority);

    /// <summary>Mức ưu tiên đã đọc từ chuỗi; mặc định Medium khi không gửi. Gọi sau khi Validate() không có lỗi.</summary>
    public TaskPriority GetPriority() => TaskInput.ParsePriority(Priority);
}

/// <summary>TD-02: công việc không có việc con thì sinh viên tự chọn tiến độ, mỗi nấc 10%.</summary>
public sealed record UpdateProgressRequest(int? ProgressPercent)
{
    public const int Step = 10;

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();

        if (ProgressPercent is null)
            errors["progressPercent"] = [FieldErrorCodes.Required];
        else if (ProgressPercent is < 0 or > 100 || ProgressPercent % Step != 0)
            errors["progressPercent"] = [FieldErrorCodes.InvalidValue];

        return errors;
    }
}

/// <summary>TD-04, QT-12: tiến độ bài tập của một môn. Môn chưa có bài tập thì không có trong danh sách.</summary>
public sealed record SubjectProgressResponse(Guid SubjectId, int TotalTasks, int CompletedTasks, int CompletionPercent);

/// <summary>Kiểm tra định dạng dùng chung cho tạo và sửa công việc.</summary>
public static class TaskInput
{
    public const int MaxTitleLength = 200;
    public const int MaxDescriptionLength = 2000;

    public static Dictionary<string, string[]> Validate(string? title, string? description, string? priority)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(title))
            errors["title"] = [FieldErrorCodes.Required];
        else if (title.Trim().Length > MaxTitleLength)
            errors["title"] = [FieldErrorCodes.TooLong];

        if (description?.Trim().Length > MaxDescriptionLength)
            errors["description"] = [FieldErrorCodes.TooLong];

        if (priority is not null && !TaskEnums.TryParse<TaskPriority>(priority, out _))
            errors["priority"] = [FieldErrorCodes.InvalidValue];

        return errors;
    }

    public static TaskPriority ParsePriority(string? priority) =>
        priority is null ? TaskPriority.Medium : TaskEnums.Parse<TaskPriority>(priority);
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
