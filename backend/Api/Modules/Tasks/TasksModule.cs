namespace CampusMate.Api.Modules.Tasks;

public static class TasksModule
{
    public static IServiceCollection AddTasksModule(this IServiceCollection services)
    {
        services.AddScoped<TaskService>();
        return services.AddScoped<ITaskReader>(provider => provider.GetRequiredService<TaskService>());
    }
}
