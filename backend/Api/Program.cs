using CampusMate.Api;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

builder.Services.AddCampusMateServices(builder.Configuration);
builder.Services.AddDataProtection().SetApplicationName($"CampusMate-{builder.Environment.EnvironmentName}");

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();

    await using var scope = app.Services.CreateAsyncScope();
    var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await context.Database.MigrateAsync();
    await app.MapSubjectsPreviewSessionAsync();
}

app.UseHttpsRedirection();
app.UseStatusCodePages();
app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health")
    .AllowAnonymous();
app.MapSubjectCatalogEndpoints();
app.MapSubjectTimetableEndpoints();

app.Run();
