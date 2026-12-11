using CampusMate.Api.Common;
using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Identity;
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

            services.AddSingleton(TimeProvider.System);
            services.AddHttpContextAccessor();
            services.AddScoped<CurrentUser>();
            services.AddScoped<ICurrentUser>(provider => provider.GetRequiredService<CurrentUser>());
            services.AddProblemDetails();
            services.AddExceptionHandler<GlobalExceptionHandler>();
            services.AddAuthorizationBuilder().AddPolicy(CurrentUser.Policy, policy => policy
                .RequireAuthenticatedUser().RequireAssertion(context => CurrentUser.GetId(context.User).HasValue));

            services.AddIdentityModule(configuration);
            services.AddFocusModule();

            return services;
        }
    }
}
