using CampusMate.Api.Common;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Modules.Materials;

public sealed class MaterialsService(
    AppDbContext db,
    ICurrentUser currentUser,
    ISubjectReader subjects,
    IFileStorage storage,
    TimeProvider timeProvider)
{
    private const int MaxFileNameLength = 255;
    private const int MaxContentTypeLength = 100;
    private const string DefaultContentType = "application/octet-stream";

    private IQueryable<Note> Notes => db.Set<Note>();
    private IQueryable<Document> Documents => db.Set<Document>();

    public async Task<IReadOnlyList<NoteResponse>> ListNotesAsync(Guid subjectId, CancellationToken cancellationToken)
    {
        await EnsureSubjectExistsAsync(subjectId, cancellationToken);

        var rows = await Notes.AsNoTracking()
            .Where(row => row.SubjectId == subjectId)
            .Select(row => new NoteResponse(
                row.Id,
                row.SubjectId,
                row.Title,
                row.Content,
                row.CreatedAt,
                row.UpdatedAt))
            .ToListAsync(cancellationToken);

        return rows
            .OrderByDescending(row => row.UpdatedAt)
            .ThenByDescending(row => row.CreatedAt)
            .ToList();
    }

    public async Task<NoteResponse> GetNoteAsync(Guid noteId, CancellationToken cancellationToken)
    {
        var note = await Notes.AsNoTracking()
            .Where(row => row.Id == noteId)
            .Select(row => new NoteResponse(
                row.Id,
                row.SubjectId,
                row.Title,
                row.Content,
                row.CreatedAt,
                row.UpdatedAt))
            .SingleOrDefaultAsync(cancellationToken);

        return note ?? throw NoteNotFound();
    }

    public async Task<NoteResponse> CreateNoteAsync(Guid subjectId, CreateNoteRequest request, CancellationToken cancellationToken)
    {
        await EnsureSubjectExistsAsync(subjectId, cancellationToken);

        var note = Note.Create(
            currentUser.RequiredId,
            subjectId,
            request.Title,
            request.Content!,
            timeProvider.GetUtcNow());

        db.Add(note);
        await db.SaveChangesAsync(cancellationToken);
        return ToNoteResponse(note);
    }

    public async Task<NoteResponse> UpdateNoteAsync(Guid noteId, UpdateNoteRequest request, CancellationToken cancellationToken)
    {
        var note = await Notes.SingleOrDefaultAsync(row => row.Id == noteId, cancellationToken)
                   ?? throw NoteNotFound();

        note.Edit(request.Title, request.Content!, timeProvider.GetUtcNow());
        await db.SaveChangesAsync(cancellationToken);
        return ToNoteResponse(note);
    }

    public async Task DeleteNoteAsync(Guid noteId, CancellationToken cancellationToken)
    {
        var deleted = await Notes.Where(row => row.Id == noteId).ExecuteDeleteAsync(cancellationToken);
        if (deleted == 0)
            throw NoteNotFound();
    }

    public async Task<IReadOnlyList<DocumentResponse>> ListDocumentsAsync(Guid subjectId, CancellationToken cancellationToken)
    {
        await EnsureSubjectExistsAsync(subjectId, cancellationToken);

        var rows = await Documents.AsNoTracking()
            .Where(row => row.SubjectId == subjectId)
            .Select(row => new DocumentResponse(
                row.Id,
                row.SubjectId,
                row.FileName,
                row.ContentType,
                row.SizeInBytes,
                row.UploadedAt))
            .ToListAsync(cancellationToken);

        return rows
            .OrderByDescending(row => row.UploadedAt)
            .ToList();
    }

    public async Task<DocumentResponse> GetDocumentAsync(Guid documentId, CancellationToken cancellationToken)
    {
        var document = await Documents.AsNoTracking()
            .Where(row => row.Id == documentId)
            .Select(row => new DocumentResponse(
                row.Id,
                row.SubjectId,
                row.FileName,
                row.ContentType,
                row.SizeInBytes,
                row.UploadedAt))
            .SingleOrDefaultAsync(cancellationToken);

        return document ?? throw DocumentNotFound();
    }

    public async Task<DocumentResponse> UploadDocumentAsync(
        Guid subjectId,
        string? rawFileName,
        string? rawContentType,
        long declaredLength,
        Stream content,
        CancellationToken cancellationToken)
    {
        await EnsureSubjectExistsAsync(subjectId, cancellationToken);

        if (declaredLength > Document.MaxSizeInBytes)
            throw new DomainException("file_too_large", "File exceeds the 10 MB limit.");
        if (declaredLength <= 0)
            throw new DomainException("empty_file", "File cannot be empty.");

        var fileName = NormalizeFileName(rawFileName);
        var contentType = NormalizeContentType(rawContentType);

        var stored = await storage.SaveAsync(currentUser.RequiredId, content, Document.MaxSizeInBytes, cancellationToken);

        try
        {
            var document = Document.Create(
                currentUser.RequiredId,
                subjectId,
                fileName,
                contentType,
                stored.SizeInBytes,
                stored.StoragePath,
                timeProvider.GetUtcNow());

            db.Add(document);
            await db.SaveChangesAsync(cancellationToken);
            return ToDocumentResponse(document);
        }
        catch
        {
            await storage.DeleteAsync(stored.StoragePath, CancellationToken.None);
            throw;
        }
    }

    public async Task<DocumentDownload> DownloadDocumentAsync(Guid documentId, CancellationToken cancellationToken)
    {
        var document = await Documents.AsNoTracking()
            .SingleOrDefaultAsync(row => row.Id == documentId, cancellationToken)
            ?? throw DocumentNotFound();

        var stream = await storage.OpenReadAsync(document.StoragePath, cancellationToken)
                     ?? throw DocumentNotFound();

        return new DocumentDownload(stream, document.ContentType, document.FileName);
    }

    public async Task DeleteDocumentAsync(Guid documentId, CancellationToken cancellationToken)
    {
        var document = await Documents.SingleOrDefaultAsync(row => row.Id == documentId, cancellationToken)
                       ?? throw DocumentNotFound();

        var storagePath = document.StoragePath;
        db.Remove(document);
        await db.SaveChangesAsync(cancellationToken);
        // Bản ghi đã xóa khỏi DB: vẫn dọn tệp trên đĩa kể cả khi client vừa hủy request.
        await storage.DeleteAsync(storagePath, CancellationToken.None);
    }

    private async Task EnsureSubjectExistsAsync(Guid subjectId, CancellationToken cancellationToken)
    {
        if (!await subjects.SubjectExistsAsync(subjectId, cancellationToken))
            throw new NotFoundException("subject_not_found", "Subject not found.");
    }

    private static string NormalizeFileName(string? rawFileName)
    {
        if (string.IsNullOrWhiteSpace(rawFileName))
            throw new DomainException("invalid_file_name", "File name is required.");

        var leaf = Path.GetFileName(rawFileName.Replace('\\', '/')).Trim();
        if (string.IsNullOrWhiteSpace(leaf))
            throw new DomainException("invalid_file_name", "File name is required.");
        if (leaf.Length > MaxFileNameLength)
            throw new DomainException("file_name_too_long", "File name must be at most 255 characters.");

        return leaf;
    }

    private static string NormalizeContentType(string? rawContentType)
    {
        if (string.IsNullOrWhiteSpace(rawContentType))
            return DefaultContentType;

        var normalized = rawContentType.Trim();
        if (normalized.Length > MaxContentTypeLength)
        {
            var semicolon = normalized.IndexOf(';');
            if (semicolon > 0)
                normalized = normalized[..semicolon].Trim();
        }

        return normalized.Length is > 0 and <= MaxContentTypeLength ? normalized : DefaultContentType;
    }

    private static NoteResponse ToNoteResponse(Note note) =>
        new(note.Id, note.SubjectId, note.Title, note.Content, note.CreatedAt, note.UpdatedAt);

    private static DocumentResponse ToDocumentResponse(Document document) =>
        new(document.Id, document.SubjectId, document.FileName, document.ContentType, document.SizeInBytes, document.UploadedAt);

    private static NotFoundException NoteNotFound() => new("note_not_found", "Note not found.");

    private static NotFoundException DocumentNotFound() => new("document_not_found", "Document not found.");
}
