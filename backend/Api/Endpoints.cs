using CampusMate.Api.Modules.Focus;
using CampusMate.Api.Modules.Identity;
using CampusMate.Api.Modules.Materials;
using CampusMate.Api.Modules.Reminders;
using CampusMate.Api.Modules.Subjects;
using CampusMate.Api.Modules.Tasks;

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
                .MapMaterialsEndpoints()
                .MapSubjectCatalogEndpoints()
                .MapSubjectTimetableEndpoints()
                .MapTaskEndpoints()
                .MapReminderEndpoints();

            return app;
        }
    }
}
