using System.Net.Mail;
using CampusMate.Api.Common;

namespace CampusMate.Api.Modules.Identity;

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
