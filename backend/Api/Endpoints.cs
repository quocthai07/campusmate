using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Subjects;

namespace CampusMate.Api;

public static class Endpoints
{
    extension(IEndpointRouteBuilder app)
    {
        public IEndpointRouteBuilder MapEndpoints()
        {
            app
                .MapIdentityEndpoints()
                .MapFocusEndpoints()
                .MapSubjectCatalogEndpoints()
                .MapSubjectTimetableEndpoints();

            return app;
        }
    }
}
