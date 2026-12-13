using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using CampusMate.Api.Common;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Materials;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Metadata;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace CampusMate.Tests.Materials;

public sealed class MaterialsEndpointTests : IAsyncLifetime
{
    private readonly SqliteConnection connection = new("Data Source=:memory:;Foreign Keys=True");
    private readonly string storageRoot = Path.Combine(Path.GetTempPath(), $"campusmate-materials-tests-{Guid.NewGuid():N}");
    private readonly TestClock clock = new();
    private WebApplication app = null!;
    private HttpClient owner = null!;
    private HttpClient stranger = null!;
    private HttpClient anonymous = null!;
    private Guid ownerSubjectId;

    public async Task InitializeAsync()
    {
        await connection.OpenAsync();
        Directory.CreateDirectory(storageRoot);

        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Configuration["FileStorage:RootPath"] = storageRoot;
        builder.Services.AddSingleton<TimeProvider>(clock);
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<CurrentUser>().AddScoped<ICurrentUser>(provider => provider.GetRequiredService<CurrentUser>());
        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        builder.Services.AddSubjectCatalogModule();
        builder.Services.AddMaterialsModule(builder.Configuration);
        builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
        builder.Services.AddProblemDetails();
        builder.Services.AddAuthentication("MaterialsTest")
            .AddScheme<AuthenticationSchemeOptions, MaterialsTestAuthentication>("MaterialsTest", _ => { });
        builder.Services.AddAuthorizationBuilder().AddPolicy(CurrentUser.Policy, policy => policy
            .RequireAuthenticatedUser().RequireAssertion(context => CurrentUser.GetId(context.User).HasValue));

        app = builder.Build();
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapSubjectCatalogEndpoints();
        app.MapMaterialsEndpoints();

        var ownerAccount = User.Create("owner@example.invalid", "test-hash", "Owner", DateTimeOffset.UnixEpoch);
        var otherAccount = User.Create("other@example.invalid", "test-hash", "Other", DateTimeOffset.UnixEpoch);
        var ownerSubject = Subject.Create(ownerAccount.Id, "Mobile Dev", "#1D4ED8");
        ownerSubjectId = ownerSubject.Id;

        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Database.EnsureCreatedAsync();
            db.AddRange(ownerAccount, otherAccount, ownerSubject);
            await db.SaveChangesAsync();
        }

        await app.StartAsync();
        owner = ClientFor(ownerAccount.Id);
        stranger = ClientFor(otherAccount.Id);
        anonymous = app.GetTestClient();
    }

    public async Task DisposeAsync()
    {
        owner.Dispose();
        stranger.Dispose();
        anonymous.Dispose();
        await app.DisposeAsync();
        await connection.DisposeAsync();
        if (Directory.Exists(storageRoot))
            Directory.Delete(storageRoot, recursive: true);
    }

    [Fact]
    public async Task NotesSupportFullCrudAndValidation()
    {
        using var invalid = await owner.PostAsJsonAsync($"/api/v1/subjects/{ownerSubjectId}/notes", new CreateNoteRequest("Title", "   "));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);

        using var tooLongTitle = await owner.PostAsJsonAsync(
            $"/api/v1/subjects/{ownerSubjectId}/notes",
            new CreateNoteRequest(new string('A', 201), "Valid content"));
        Assert.Equal(HttpStatusCode.BadRequest, tooLongTitle.StatusCode);

        var createdAt = clock.GetUtcNow();
        using var createResponse = await owner.PostAsJsonAsync(
            $"/api/v1/subjects/{ownerSubjectId}/notes",
            new CreateNoteRequest("  Tuần 1  ", "Nội dung ghi chú ban đầu"));

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<NoteResponse>();
        Assert.NotNull(created);
        Assert.Equal($"/api/v1/notes/{created.Id}", createResponse.Headers.Location?.OriginalString);
        Assert.Equal("Tuần 1", created.Title);
        Assert.Equal("Nội dung ghi chú ban đầu", created.Content);
        Assert.Equal(createdAt, created.CreatedAt);
        Assert.Equal(createdAt, created.UpdatedAt);

        clock.Advance(TimeSpan.FromMinutes(5));
        using var updateResponse = await owner.PutAsJsonAsync(
            $"/api/v1/notes/{created.Id}",
            new UpdateNoteRequest("Tuần 1 (đã sửa)", "Nội dung mới"));

        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        var updated = await updateResponse.Content.ReadFromJsonAsync<NoteResponse>();
        Assert.NotNull(updated);
        Assert.Equal("Tuần 1 (đã sửa)", updated.Title);
        Assert.Equal("Nội dung mới", updated.Content);
        Assert.Equal(createdAt, updated.CreatedAt);
        Assert.Equal(clock.GetUtcNow(), updated.UpdatedAt);

        var list = await owner.GetFromJsonAsync<List<NoteResponse>>($"/api/v1/subjects/{ownerSubjectId}/notes");
        var single = Assert.Single(list!);
        Assert.Equal(updated.Id, single.Id);

        var fetched = await owner.GetFromJsonAsync<NoteResponse>($"/api/v1/notes/{created.Id}");
        Assert.Equal("Nội dung mới", fetched!.Content);

        using var deleteResponse = await owner.DeleteAsync($"/api/v1/notes/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        using var afterDelete = await owner.GetAsync($"/api/v1/notes/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);
    }

    [Fact]
    public async Task DocumentsSupportUploadDownloadAndDeleteWithServerGeneratedPaths()
    {
        var pdfBytes = Encoding.UTF8.GetBytes("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n");
        using var upload = await UploadAsync(owner, ownerSubjectId, "../../BaiGiang Tuan1.pdf", "application/pdf", pdfBytes);

        Assert.Equal(HttpStatusCode.Created, upload.StatusCode);
        var created = await upload.Content.ReadFromJsonAsync<DocumentResponse>();
        Assert.NotNull(created);
        Assert.Equal($"/api/v1/documents/{created.Id}", upload.Headers.Location?.OriginalString);
        Assert.Equal("BaiGiang Tuan1.pdf", created.FileName);
        Assert.Equal("application/pdf", created.ContentType);
        Assert.Equal(pdfBytes.Length, created.SizeInBytes);

        // R-34: tên tệp trên đĩa do máy chủ sinh, không dùng tên tệp người dùng gửi.
        var filesOnDisk = Directory.GetFiles(storageRoot, "*", SearchOption.AllDirectories);
        var storedFile = Assert.Single(filesOnDisk);
        Assert.DoesNotContain("BaiGiang", Path.GetFileName(storedFile), StringComparison.OrdinalIgnoreCase);

        var list = await owner.GetFromJsonAsync<List<DocumentResponse>>($"/api/v1/subjects/{ownerSubjectId}/documents");
        Assert.Single(list!);

        var metadata = await owner.GetFromJsonAsync<DocumentResponse>($"/api/v1/documents/{created.Id}");
        Assert.Equal(created.FileName, metadata!.FileName);

        using var download = await owner.GetAsync($"/api/v1/documents/{created.Id}/download");
        Assert.Equal(HttpStatusCode.OK, download.StatusCode);
        Assert.Equal("application/pdf", download.Content.Headers.ContentType?.MediaType);
        Assert.Equal("BaiGiang Tuan1.pdf", download.Content.Headers.ContentDisposition?.FileNameStar
            ?? download.Content.Headers.ContentDisposition?.FileName?.Trim('"'));
        Assert.Equal(pdfBytes, await download.Content.ReadAsByteArrayAsync());

        using var delete = await owner.DeleteAsync($"/api/v1/documents/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.Empty(Directory.GetFiles(storageRoot, "*", SearchOption.AllDirectories));

        using var afterDelete = await owner.GetAsync($"/api/v1/documents/{created.Id}/download");
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);
    }

    [Theory]
    [InlineData(Document.MaxSizeInBytes + 1)]
    [InlineData(11 * 1024 * 1024)]
    [InlineData(31 * 1024 * 1024)]
    public async Task UploadRejectsOversizedFilesConsistentlyWith413AndCode(int sizeInBytes)
    {
        var oversized = new byte[sizeInBytes];
        using var response = await UploadAsync(owner, ownerSubjectId, "huge.pdf", "application/pdf", oversized);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Equal("file_too_large", (await ProblemAsync(response)).GetProperty("code").GetString());
        Assert.Empty(Directory.GetFiles(storageRoot, "*", SearchOption.AllDirectories));
    }

    [Fact]
    public async Task UploadRejectsOversizedChunkedStreamWith413AndCode()
    {
        var oversized = new byte[11 * 1024 * 1024];
        using var multipart = new MultipartFormDataContent();
        using var fileContent = new StreamContent(new NonSeekableMemoryStream(oversized));
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("application/pdf");
        multipart.Add(fileContent, "file", "chunked.pdf");

        using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/subjects/{ownerSubjectId}/documents")
        {
            Content = multipart
        };
        request.Headers.TransferEncodingChunked = true;

        using var response = await owner.SendAsync(request);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Equal("file_too_large", (await ProblemAsync(response)).GetProperty("code").GetString());
        Assert.Empty(Directory.GetFiles(storageRoot, "*", SearchOption.AllDirectories));
    }

    [Fact]
    public void UploadEndpointDeclaresOpenApiResponsesIncluding401404And413()
    {
        var endpoints = app.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>();

        var uploadEndpoint = Assert.Single(endpoints, endpoint =>
            endpoint.RoutePattern.RawText == "/api/v1/subjects/{subjectId:guid}/documents"
            && endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods.Contains(HttpMethods.Post) == true);

        var statusCodes = uploadEndpoint.Metadata
            .GetOrderedMetadata<IProducesResponseTypeMetadata>()
            .Select(metadata => metadata.StatusCode)
            .ToHashSet();

        Assert.Contains(StatusCodes.Status201Created, statusCodes);
        Assert.Contains(StatusCodes.Status400BadRequest, statusCodes);
        Assert.Contains(StatusCodes.Status401Unauthorized, statusCodes);
        Assert.Contains(StatusCodes.Status404NotFound, statusCodes);
        Assert.Contains(StatusCodes.Status413PayloadTooLarge, statusCodes);

        var accepts = uploadEndpoint.Metadata.GetMetadata<IAcceptsMetadata>();
        Assert.NotNull(accepts);
        Assert.Contains("multipart/form-data", accepts.ContentTypes);
        Assert.Equal(typeof(UploadDocumentRequest), accepts.RequestType);

        var downloadEndpoint = Assert.Single(endpoints, endpoint =>
            endpoint.RoutePattern.RawText == "/api/v1/documents/{id:guid}/download"
            && endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods.Contains(HttpMethods.Get) == true);

        var downloadStatusCodes = downloadEndpoint.Metadata
            .GetOrderedMetadata<IProducesResponseTypeMetadata>()
            .Select(metadata => metadata.StatusCode)
            .ToHashSet();

        Assert.Contains(StatusCodes.Status200OK, downloadStatusCodes);
        Assert.Contains(StatusCodes.Status206PartialContent, downloadStatusCodes);
        Assert.Contains(StatusCodes.Status416RangeNotSatisfiable, downloadStatusCodes);
        Assert.Contains(StatusCodes.Status401Unauthorized, downloadStatusCodes);
        Assert.Contains(StatusCodes.Status404NotFound, downloadStatusCodes);
    }

    [Fact]
    public async Task UploadRejectsMissingMultipartBoundary()
    {
        using var body = new ByteArrayContent(Encoding.UTF8.GetBytes("missing boundary"));
        body.Headers.ContentType = new MediaTypeHeaderValue("multipart/form-data");
        using var response = await owner.PostAsync($"/api/v1/subjects/{ownerSubjectId}/documents", body);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("validation_failed", (await ProblemAsync(response)).GetProperty("code").GetString());
        Assert.Empty(Directory.GetFiles(storageRoot, "*", SearchOption.AllDirectories));
    }

    [Fact]
    public async Task UploadRejectsEmptyFileAndMissingFileField()
    {
        using var empty = await UploadAsync(owner, ownerSubjectId, "empty.txt", "text/plain", []);
        Assert.Equal(HttpStatusCode.BadRequest, empty.StatusCode);
        Assert.Equal("empty_file", (await ProblemAsync(empty)).GetProperty("code").GetString());
        Assert.Empty(Directory.GetFiles(storageRoot, "*", SearchOption.AllDirectories));

        using var multipart = new MultipartFormDataContent();
        multipart.Add(new StringContent("ignored"), "other");
        using var missing = await owner.PostAsync($"/api/v1/subjects/{ownerSubjectId}/documents", multipart);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
    }

    [Fact]
    public async Task AnotherAccountGets404ForEveryNoteAndDocumentEndpoint()
    {
        using var noteCreate = await owner.PostAsJsonAsync(
            $"/api/v1/subjects/{ownerSubjectId}/notes",
            new CreateNoteRequest("Riêng tư", "Ghi chú của tài khoản A"));
        var note = (await noteCreate.Content.ReadFromJsonAsync<NoteResponse>())!;

        using var docCreate = await UploadAsync(
            owner, ownerSubjectId, "secret.pdf", "application/pdf", Encoding.UTF8.GetBytes("%PDF-1.4 secret"));
        var doc = (await docCreate.Content.ReadFromJsonAsync<DocumentResponse>())!;

        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync($"/api/v1/documents/{doc.Id}/download")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/v1/subjects/{ownerSubjectId}/notes")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PostAsJsonAsync(
            $"/api/v1/subjects/{ownerSubjectId}/notes", new CreateNoteRequest("X", "Y"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/v1/notes/{note.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PutAsJsonAsync(
            $"/api/v1/notes/{note.Id}", new UpdateNoteRequest("Hacked", "Hacked"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.DeleteAsync($"/api/v1/notes/{note.Id}")).StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/v1/subjects/{ownerSubjectId}/documents")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await UploadAsync(
            stranger, ownerSubjectId, "hack.pdf", "application/pdf", Encoding.UTF8.GetBytes("data"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/v1/documents/{doc.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/v1/documents/{doc.Id}/download")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.DeleteAsync($"/api/v1/documents/{doc.Id}")).StatusCode);
    }

    [Fact]
    public async Task DeletingSubjectReportsImpactAndCascadesNotesAndDocuments()
    {
        using var noteCreate = await owner.PostAsJsonAsync(
            $"/api/v1/subjects/{ownerSubjectId}/notes",
            new CreateNoteRequest("Note", "Body"));
        var note = (await noteCreate.Content.ReadFromJsonAsync<NoteResponse>())!;

        using var docCreate = await UploadAsync(
            owner, ownerSubjectId, "slide.pdf", "application/pdf", Encoding.UTF8.GetBytes("%PDF-1.4"));
        var doc = (await docCreate.Content.ReadFromJsonAsync<DocumentResponse>())!;

        var impact = await owner.GetFromJsonAsync<SubjectDeletionImpactResponse>($"/api/v1/subjects/{ownerSubjectId}/deletion-impact");
        Assert.Equal(1, impact!.NoteCount);
        Assert.Equal(1, impact.DocumentCount);

        using var deleteSubject = await owner.DeleteAsync($"/api/v1/subjects/{ownerSubjectId}");
        Assert.Equal(HttpStatusCode.NoContent, deleteSubject.StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"/api/v1/notes/{note.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"/api/v1/documents/{doc.Id}")).StatusCode);
    }

    private static async Task<HttpResponseMessage> UploadAsync(
        HttpClient client, Guid subjectId, string fileName, string contentType, byte[] bytes)
    {
        using var multipart = new MultipartFormDataContent();
        using var fileContent = new ByteArrayContent(bytes);
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse(contentType);
        multipart.Add(fileContent, "file", fileName);
        return await client.PostAsync($"/api/v1/subjects/{subjectId}/documents", multipart);
    }

    private HttpClient ClientFor(Guid userId)
    {
        var client = app.GetTestClient();
        client.DefaultRequestHeaders.Add("X-Test-UserId", userId.ToString());
        return client;
    }

    private static async Task<JsonElement> ProblemAsync(HttpResponseMessage response) =>
        (await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync())).RootElement.Clone();

    private sealed class NonSeekableMemoryStream(byte[] buffer) : MemoryStream(buffer)
    {
        public override bool CanSeek => false;

        public override long Length => throw new NotSupportedException();
    }

    private sealed class TestClock : TimeProvider
    {
        private DateTimeOffset now = new(2026, 12, 13, 2, 0, 0, TimeSpan.Zero);

        public override DateTimeOffset GetUtcNow() => now;

        public void Advance(TimeSpan duration) => now += duration;
    }

    private sealed class MaterialsTestAuthentication(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Request.Headers.TryGetValue("X-Test-UserId", out var userId))
                return Task.FromResult(AuthenticateResult.NoResult());

            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString())], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name)));
        }
    }
}
