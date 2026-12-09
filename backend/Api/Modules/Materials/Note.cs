using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Materials;

public class Note : IUserOwned
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public Guid SubjectId { get; private set; }
    public string? Title { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }

    private Note() { }

    public static Note Create(Guid userId, Guid subjectId, string? title, string content, DateTimeOffset now)
    {
        var note = new Note
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            SubjectId = subjectId,
            CreatedAt = now.ToUniversalTime()
        };
        note.Edit(title, content, now);
        return note;
    }

    public void Edit(string? title, string content, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(content);
        Title = string.IsNullOrWhiteSpace(title) ? null : title.Trim();
        Content = content;
        UpdatedAt = now.ToUniversalTime();
    }
}
