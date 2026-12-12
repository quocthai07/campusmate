using System.ComponentModel.DataAnnotations;

namespace CampusMate.Api.Modules.Identity;

/// <summary>Cấu hình token. SigningKey chỉ đặt qua biến môi trường Jwt__SigningKey (R-32).</summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required]
    public string Issuer { get; set; } = string.Empty;

    [Required]
    public string Audience { get; set; } = string.Empty;

    [Required, MinLength(32, ErrorMessage = "Jwt:SigningKey must be at least 32 characters.")]
    public string SigningKey { get; set; } = string.Empty;

    [Range(1, 60)]
    public int AccessMinutes { get; set; } = 15;

    [Range(1, 90)]
    public int RefreshDays { get; set; } = 30;
}
