using CampusMate.Api.Common;
using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Persistence;
using Microsoft.AspNetCore.Authentication.BearerToken;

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
            services.AddHttpContextAccessor();
            services.AddScoped<CurrentUser>();
            services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
            services.AddAuthorizationBuilder().AddPolicy(CurrentUser.Policy, policy => policy
                .RequireAuthenticatedUser().RequireAssertion(context => CurrentUser.GetId(context.User).HasValue));
            services.AddProblemDetails();
            services.AddSubjectCatalog();

            return services;
        }
    }
}
