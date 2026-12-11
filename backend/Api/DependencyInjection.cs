using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Persistence;

namespace CampusMate.Api;

public static class DependencyInjection
{
    extension(IServiceCollection services)
    {
        public IServiceCollection AddCampusMateServices(IConfiguration configuration)
        {
            services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
            
            services.AddAppDbContext(configuration);

            services.AddFocusModule();

            return services;
        }
    }
}