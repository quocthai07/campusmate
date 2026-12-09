using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CampusMate.Api.Modules.Focus;

public class FocusSettingsConfiguration : IEntityTypeConfiguration<FocusSettings>
{
    public void Configure(EntityTypeBuilder<FocusSettings> builder)
    {
        builder.HasKey(x => x.UserId);
    }
}

public class FocusSessionConfiguration : IEntityTypeConfiguration<FocusSession>
{
    public void Configure(EntityTypeBuilder<FocusSession> builder)
    {
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.UserId, x.SessionId }).IsUnique();
    }
}

public class FocusRewardConfiguration : IEntityTypeConfiguration<FocusReward>
{
    public void Configure(EntityTypeBuilder<FocusReward> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).HasMaxLength(200).IsRequired();
        builder.HasIndex(x => x.UserId);
    }
}
