namespace CampusMate.Api.Modules.Materials;

public sealed class FileStorageOptions
{
    public const string SectionName = "FileStorage";

    public string RootPath { get; set; } = "uploads";
}

public sealed record StoredFile(string StoragePath, long SizeInBytes);

/// <summary>Tách lưu trữ tệp khỏi nghiệp vụ (R-05, R-34). Tên tệp trên đĩa do máy chủ sinh.</summary>
public interface IFileStorage
{
    Task<StoredFile> SaveAsync(Guid userId, Stream content, long maxSizeInBytes, CancellationToken cancellationToken);

    Task<Stream?> OpenReadAsync(string storagePath, CancellationToken cancellationToken);

    Task DeleteAsync(string storagePath, CancellationToken cancellationToken);
}
