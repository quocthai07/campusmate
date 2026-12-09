using Microsoft.Extensions.DependencyInjection.Extensions;

namespace CampusMate.Api.Modules.Focus;

public static class FocusModule
{
    public static IServiceCollection AddFocusModule(this IServiceCollection services)
    {
        services.TryAddSingleton(TimeProvider.System);
        return services.AddScoped<FocusService>();
    }
}
