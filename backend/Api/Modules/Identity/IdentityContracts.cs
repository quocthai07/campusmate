using System.Net.Mail;

namespace CampusMate.Api.Modules.Identity;

/// <summary>Mã lỗi của từng ô nhập. Frontend dịch các mã này sang câu hiển thị.</summary>
public static class FieldErrorCodes
{
    public const string Required = "required";
    public const string TooShort = "too_short";
    public const string TooLong = "too_long";
    public const string InvalidFormat = "invalid_format";
}

public sealed record RegisterRequest(string? FullName, string? Email, string? Password)
{
    public const int MinPasswordLength = 8;
    public const int MaxPasswordLength = 128;
    public const int MaxFullNameLength = 100;
    public const int MaxEmailLength = 256;

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(FullName))
            errors["fullName"] = [FieldErrorCodes.Required];
        else if (FullName.Trim().Length > MaxFullNameLength)
            errors["fullName"] = [FieldErrorCodes.TooLong];

        if (string.IsNullOrWhiteSpace(Email))
            errors["email"] = [FieldErrorCodes.Required];
        else if (Email.Trim().Length > MaxEmailLength)
            errors["email"] = [FieldErrorCodes.TooLong];
        else if (!IdentityValidation.IsValidEmail(Email))
            errors["email"] = [FieldErrorCodes.InvalidFormat];

        if (string.IsNullOrEmpty(Password))
            errors["password"] = [FieldErrorCodes.Required];
        else if (Password.Length < MinPasswordLength)
            errors["password"] = [FieldErrorCodes.TooShort];
        else if (Password.Length > MaxPasswordLength)
            errors["password"] = [FieldErrorCodes.TooLong];

        return errors;
    }
}

public sealed record LoginRequest(string? Email, string? Password)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(Email))
            errors["email"] = [FieldErrorCodes.Required];

        if (string.IsNullOrEmpty(Password))
            errors["password"] = [FieldErrorCodes.Required];

        return errors;
    }
}

public sealed record UserResponse(Guid Id, string Email, string FullName, string TimeZoneId);

public sealed record AuthResponse(string AccessToken, string TokenType, DateTimeOffset ExpiresAt, UserResponse User);

internal static class IdentityValidation
{
    public static bool IsValidEmail(string email)
    {
        var trimmed = email.Trim();
        return MailAddress.TryCreate(trimmed, out var address) && address.Address == trimmed;
    }
}
