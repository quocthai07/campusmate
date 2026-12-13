using CampusMate.Api.Common;
using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Materials;
using CampusMate.Api.Modules.Reminders;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Modules.Tasks;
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

            services
                .AddScoped<CurrentUser>()
                .AddScoped<ICurrentUser>(provider => provider.GetRequiredService<CurrentUser>());

            services.AddExceptionHandler<GlobalExceptionHandler>();

            services
                .AddIdentityModule(configuration)
                .AddFocusModule()
                .AddMaterialsModule(configuration)
                .AddSubjectCatalogModule()
                .AddTasksModule()
                .AddReminderModule();

            services.AddAuthentication();
            services.AddAuthorizationBuilder().AddPolicy(CurrentUser.Policy, policy => policy
                .RequireAuthenticatedUser().RequireAssertion(context => CurrentUser.GetId(context.User).HasValue));

            services.AddProblemDetails();

            return services;
        }
    }
}
