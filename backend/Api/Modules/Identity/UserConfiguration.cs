using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CampusMate.Api.Modules.Identity;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Email).HasMaxLength(256).IsRequired();
        builder.HasIndex(x => x.Email).IsUnique();
        builder.Property(x => x.GoogleSubject).HasMaxLength(255);
        builder.HasIndex(x => x.GoogleSubject).IsUnique();
        builder.Property(x => x.IdentityVersion).IsConcurrencyToken();
        builder.OwnsOne(x => x.Challenge, challenge =>
        {
            challenge.ToTable("EmailChallenge");
            challenge.WithOwner().HasForeignKey("UserId");
            challenge.Property(c => c.Digest).IsRequired();
        });
        builder.OwnsMany(x => x.Sessions, sessions =>
        {
            sessions.ToTable("LoginSession");
            sessions.WithOwner().HasForeignKey("UserId");
            sessions.HasKey(s => s.Id);
            sessions.Property(s => s.Id).ValueGeneratedNever();
            sessions.Property(s => s.RefreshTokenHash).HasMaxLength(64).IsConcurrencyToken();
            sessions.HasIndex(s => s.RefreshTokenHash).IsUnique();
        });
        builder.Property(x => x.FullName).HasMaxLength(100).IsRequired();
        builder.Property(x => x.TimeZoneId).HasMaxLength(64).IsRequired();
    }
}
