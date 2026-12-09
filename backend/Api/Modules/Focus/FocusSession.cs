namespace CampusMate.Api.Modules.Focus;

public class FocusSession
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid SessionId { get; set; }
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset EndedAt { get; set; }
    public int PointsEarned { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
