namespace CampusMate.Api.Modules.Materials;

public static class MaterialsModule
{
    public static IServiceCollection AddMaterialsModule(this IServiceCollection services, IConfiguration configuration)
    {
        services
            .AddOptions<FileStorageOptions>()
            .Bind(configuration.GetSection(FileStorageOptions.SectionName));

        services.AddSingleton<IFileStorage, LocalFileStorage>();
        services.AddScoped<MaterialsService>();
        return services;
    }
}
