namespace CampusMate.Api.Modules.Focus;

public class FocusSettings
{
    public Guid UserId { get; set; }
    public int FocusMinutes { get; set; }
    public int PointsPerSession { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
