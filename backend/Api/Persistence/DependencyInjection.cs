using Microsoft.EntityFrameworkCore;

namespace CampusMate.Api.Persistence;

public static class DependencyInjection
{
    extension(IServiceCollection services)
    {
        public IServiceCollection AddAppDbContext(IConfiguration configuration)
        {
            services.AddDbContext<AppDbContext>(options =>
            {
                options.UseNpgsql(
                    configuration.GetConnectionString("Postgres")
                    ?? throw new InvalidOperationException("Missing Postgres connection configuration."));
            });

            return services;
        }
    }
}