using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Materials;

public sealed record CreateNoteRequest(string? Title, string? Content)
{
    public Dictionary<string, string[]> Validate() => NoteValidation.Validate(Title, Content);
}

public sealed record UpdateNoteRequest(string? Title, string? Content)
{
    public Dictionary<string, string[]> Validate() => NoteValidation.Validate(Title, Content);
}

public sealed record NoteResponse(
    Guid Id,
    Guid SubjectId,
    string? Title,
    string Content,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

// OpenAPI describes the named form field. The endpoint reads the body after setting its size limit.
public sealed record UploadDocumentRequest(IFormFile File);

public sealed record DocumentResponse(
    Guid Id,
    Guid SubjectId,
    string FileName,
    string ContentType,
    long SizeInBytes,
    DateTimeOffset UploadedAt);

public sealed record DocumentDownload(Stream Content, string ContentType, string FileName);

internal static class NoteValidation
{
    public const int MaxTitleLength = 200;

    public static Dictionary<string, string[]> Validate(string? title, string? content)
    {
        var errors = new Dictionary<string, string[]>();

        if (title is not null && title.Trim().Length > MaxTitleLength)
            errors["title"] = [FieldErrorCodes.TooLong];

        if (string.IsNullOrWhiteSpace(content))
            errors["content"] = [FieldErrorCodes.Required];

        return errors;
    }
}
