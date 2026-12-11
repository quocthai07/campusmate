using CampusMate.Api.Modules.Identity;

namespace CampusMate.Api;

public static class Endpoints
{
    extension(IEndpointRouteBuilder app)
    {
        public IEndpointRouteBuilder MapEndpoints()
        {
            app.MapIdentityEndpoints();

            return app;
        }
    }
}
