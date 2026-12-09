using CampusMate.Api.Modules.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CampusMate.Api.Modules.Focus;

public class FocusSettingsConfiguration : IEntityTypeConfiguration<FocusSettings>
{
    public void Configure(EntityTypeBuilder<FocusSettings> builder)
    {
        builder.HasKey(x => x.UserId);
        builder.HasOne<User>().WithOne().HasForeignKey<FocusSettings>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
