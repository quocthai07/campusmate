using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Materials;

public class Document : IUserOwned
{
    public const long MaxSizeInBytes = 10 * 1024 * 1024;

    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public Guid SubjectId { get; private set; }
    public string FileName { get; private set; } = string.Empty;
    public string ContentType { get; private set; } = string.Empty;
    public long SizeInBytes { get; private set; }
    public string StoragePath { get; private set; } = string.Empty;
    public DateTimeOffset UploadedAt { get; private set; }

    private Document() { }

    public static Document Create(Guid userId, Guid subjectId, string fileName, string contentType, long size, string path, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(fileName);
        ArgumentException.ThrowIfNullOrWhiteSpace(contentType);
        ArgumentException.ThrowIfNullOrWhiteSpace(path);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(size);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(size, MaxSizeInBytes);

        return new Document
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            SubjectId = subjectId,
            FileName = fileName.Trim(),
            ContentType = contentType.Trim(),
            SizeInBytes = size,
            StoragePath = path,
            UploadedAt = now.ToUniversalTime()
        };
    }
}
