using CampusMate.Api.Common;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Net.Http.Headers;

namespace CampusMate.Api.Modules.Materials;

public static class MaterialsEndpoints
{
    // Giới hạn toàn bộ request multipart: 10 MB tệp + 256 KB cho header và boundary.
    internal const long MaxMultipartRequestBytes = Document.MaxSizeInBytes + (256 * 1024);

    public static IEndpointRouteBuilder MapMaterialsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1").WithTags("Materials").RequireAuthorization(CurrentUser.Policy);

        group.MapGet("/subjects/{subjectId:guid}/notes", async (Guid subjectId, MaterialsService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListNotesAsync(subjectId, ct)))
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPost("/subjects/{subjectId:guid}/notes", async Task<Results<Created<NoteResponse>, ValidationProblem>> (
            Guid subjectId, CreateNoteRequest request, MaterialsService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            var note = await service.CreateNoteAsync(subjectId, request, ct);
            return TypedResults.Created($"/api/v1/notes/{note.Id}", note);
        })
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet("/notes/{id:guid}", async (Guid id, MaterialsService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetNoteAsync(id, ct)))
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPut("/notes/{id:guid}", async Task<Results<Ok<NoteResponse>, ValidationProblem>> (
            Guid id, UpdateNoteRequest request, MaterialsService service, CancellationToken ct) =>
        {
            var errors = request.Validate();
            if (errors.Count > 0)
                return ValidationFailed(errors);

            return TypedResults.Ok(await service.UpdateNoteAsync(id, request, ct));
        })
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapDelete("/notes/{id:guid}", async (Guid id, MaterialsService service, CancellationToken ct) =>
        {
            await service.DeleteNoteAsync(id, ct);
            return TypedResults.NoContent();
        })
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet("/subjects/{subjectId:guid}/documents", async (Guid subjectId, MaterialsService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListDocumentsAsync(subjectId, ct)))
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPost("/subjects/{subjectId:guid}/documents", async Task<Results<Created<DocumentResponse>, ValidationProblem>> (
            Guid subjectId, HttpRequest httpRequest, MaterialsService service, CancellationToken ct) =>
        {
            var bodySizeFeature = httpRequest.HttpContext.Features.Get<IHttpMaxRequestBodySizeFeature>();
            if (bodySizeFeature is { IsReadOnly: false })
                bodySizeFeature.MaxRequestBodySize = MaxMultipartRequestBytes;

            if (httpRequest.ContentLength > MaxMultipartRequestBytes)
                throw new DomainException("file_too_large", "File exceeds the 10 MB limit.");

            if (!MediaTypeHeaderValue.TryParse(httpRequest.ContentType, out var mediaType) ||
                !string.Equals(mediaType.MediaType.Value, "multipart/form-data", StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(HeaderUtilities.RemoveQuotes(mediaType.Boundary).Value))
                return ValidationFailed(new() { ["file"] = [FieldErrorCodes.Required] });

            var form = await httpRequest.ReadFormAsync(new FormOptions
            {
                MultipartBodyLengthLimit = MaxMultipartRequestBytes
            }, ct);

            var file = form.Files.GetFile("file");
            if (file is null)
                return ValidationFailed(new() { ["file"] = [FieldErrorCodes.Required] });

            await using var stream = file.OpenReadStream();
            var document = await service.UploadDocumentAsync(
                subjectId,
                file.FileName,
                file.ContentType,
                file.Length,
                stream,
                ct);

            return TypedResults.Created($"/api/v1/documents/{document.Id}", document);
        })
        .DisableAntiforgery()
        .Accepts<UploadDocumentRequest>("multipart/form-data")
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status413PayloadTooLarge);

        group.MapGet("/documents/{id:guid}", async (Guid id, MaterialsService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetDocumentAsync(id, ct)))
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet("/documents/{id:guid}/download", async (Guid id, MaterialsService service, CancellationToken ct) =>
        {
            var download = await service.DownloadDocumentAsync(id, ct);
            return TypedResults.File(
                download.Content,
                contentType: download.ContentType,
                fileDownloadName: download.FileName,
                enableRangeProcessing: true);
        })
        .Produces<Stream>(StatusCodes.Status200OK, "application/octet-stream")
        .Produces<Stream>(StatusCodes.Status206PartialContent, "application/octet-stream")
        .Produces(StatusCodes.Status416RangeNotSatisfiable)
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapDelete("/documents/{id:guid}", async (Guid id, MaterialsService service, CancellationToken ct) =>
        {
            await service.DeleteDocumentAsync(id, ct);
            return TypedResults.NoContent();
        })
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        return app;
    }

    private static ValidationProblem ValidationFailed(Dictionary<string, string[]> errors) =>
        TypedResults.ValidationProblem(
            errors,
            detail: "One or more fields are invalid.",
            extensions: new Dictionary<string, object?> { ["code"] = "validation_failed" });
}
