using CampusMate.Api.Common;
using Microsoft.Extensions.Options;

namespace CampusMate.Api.Modules.Materials;

public sealed class LocalFileStorage : IFileStorage
{
    private const int BufferSize = 81920;
    private readonly string rootDirectory;
    private readonly string rootPrefix;
    private readonly ILogger<LocalFileStorage> logger;

    public LocalFileStorage(
        IOptions<FileStorageOptions> options,
        IHostEnvironment environment,
        ILogger<LocalFileStorage> logger)
    {
        this.logger = logger;
        var configured = options.Value.RootPath;
        var path = string.IsNullOrWhiteSpace(configured) ? "uploads" : configured.Trim();
        rootDirectory = Path.GetFullPath(path, environment.ContentRootPath);
        rootPrefix = rootDirectory.EndsWith(Path.DirectorySeparatorChar)
            ? rootDirectory
            : rootDirectory + Path.DirectorySeparatorChar;
    }

    public async Task<StoredFile> SaveAsync(Guid userId, Stream content, long maxSizeInBytes, CancellationToken cancellationToken)
    {
        var relativePath = $"{userId:N}/{Guid.NewGuid():N}";
        var fullPath = ResolveSafePath(relativePath);
        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);

        long totalBytes = 0;
        var buffer = new byte[BufferSize];

        try
        {
            await using (var destination = new FileStream(
                fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, BufferSize, useAsync: true))
            {
                while (true)
                {
                    var bytesRead = await content.ReadAsync(buffer, cancellationToken);
                    if (bytesRead == 0)
                        break;

                    totalBytes += bytesRead;
                    if (totalBytes > maxSizeInBytes)
                        throw new DomainException("file_too_large", "File exceeds the 10 MB limit.");

                    await destination.WriteAsync(buffer.AsMemory(0, bytesRead), cancellationToken);
                }

                await destination.FlushAsync(cancellationToken);
            }

            if (totalBytes == 0)
                throw new DomainException("empty_file", "File cannot be empty.");

            return new StoredFile(relativePath, totalBytes);
        }
        catch
        {
            TryDeleteFile(fullPath, relativePath);
            throw;
        }
    }

    public Task<Stream?> OpenReadAsync(string storagePath, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var fullPath = ResolveSafePath(storagePath);
        if (!File.Exists(fullPath))
            return Task.FromResult<Stream?>(null);

        Stream stream = new FileStream(
            fullPath, FileMode.Open, FileAccess.Read, FileShare.Read, BufferSize, useAsync: true);
        return Task.FromResult<Stream?>(stream);
    }

    public Task DeleteAsync(string storagePath, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var fullPath = ResolveSafePath(storagePath);
        TryDeleteFile(fullPath, storagePath);
        return Task.CompletedTask;
    }

    private string ResolveSafePath(string storagePath)
    {
        if (string.IsNullOrWhiteSpace(storagePath))
            throw new InvalidOperationException("Storage path cannot be empty.");

        var normalized = storagePath.Replace('/', Path.DirectorySeparatorChar).Replace('\\', Path.DirectorySeparatorChar);
        var fullPath = Path.GetFullPath(Path.Combine(rootDirectory, normalized));
        if (!fullPath.StartsWith(rootPrefix, StringComparison.Ordinal))
            throw new InvalidOperationException("Storage path escapes the configured root directory.");

        return fullPath;
    }

    private void TryDeleteFile(string fullPath, string storagePath)
    {
        try
        {
            if (File.Exists(fullPath))
                File.Delete(fullPath);
        }
        catch (IOException ex)
        {
            logger.LogWarning(ex, "Failed to delete stored document file at {StoragePath}.", storagePath);
        }
        catch (UnauthorizedAccessException ex)
        {
            logger.LogWarning(ex, "Permission denied while deleting stored document file at {StoragePath}.", storagePath);
        }
    }
}
