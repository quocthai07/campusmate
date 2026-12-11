using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Subjects;

public class Subject : IUserOwned
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Color { get; private set; } = string.Empty;
    public string? Code { get; private set; }
    public int? Credits { get; private set; }
    public string? Lecturer { get; private set; }

    private Subject() { }

    public static Subject Create(Guid userId, string name, string color, string? code = null,
        int? credits = null, string? lecturer = null)
    {
        var subject = new Subject { Id = Guid.NewGuid(), UserId = userId };
        subject.Update(name, color, code, credits, lecturer);
        return subject;
    }

    public void Update(string name, string color, string? code, int? credits, string? lecturer)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentException.ThrowIfNullOrWhiteSpace(color);
        if (credits is not null)
            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(credits.Value);

        Name = name.Trim();
        Color = color.Trim();
        Code = string.IsNullOrWhiteSpace(code) ? null : code.Trim();
        Credits = credits;
        Lecturer = string.IsNullOrWhiteSpace(lecturer) ? null : lecturer.Trim();
    }
}
