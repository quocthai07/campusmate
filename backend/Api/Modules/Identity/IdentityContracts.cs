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
        var errors = IdentityValidation.ValidateEmail(Email);

        if (string.IsNullOrWhiteSpace(FullName))
            errors["fullName"] = [FieldErrorCodes.Required];
        else if (FullName.Trim().Length > MaxFullNameLength)
            errors["fullName"] = [FieldErrorCodes.TooLong];

        IdentityValidation.CheckNewPassword(Password, "password", errors);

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
        else if (Email.Length > RegisterRequest.MaxEmailLength)
            errors["email"] = [FieldErrorCodes.TooLong];

        if (string.IsNullOrEmpty(Password))
            errors["password"] = [FieldErrorCodes.Required];
        else if (Password.Length > RegisterRequest.MaxPasswordLength)
            errors["password"] = [FieldErrorCodes.TooLong];

        return errors;
    }
}

public sealed record UserResponse(Guid Id, string Email, string FullName, string TimeZoneId);

public sealed record RegistrationResponse(string Email, bool RequiresEmailVerification);

public sealed record AuthResponse(string AccessToken, string TokenType, DateTimeOffset ExpiresAt,
    UserResponse User, string RefreshToken, DateTimeOffset RefreshExpiresAt);

public sealed record EmailRequest(string? Email);
public sealed record VerifyEmailRequest(string? Email, string? Code);
public sealed record ResetPasswordRequest(string? Email, string? Code, string? NewPassword);
public sealed record GoogleLoginRequest(string? IdToken);
public sealed record RefreshTokenRequest(string? RefreshToken);

internal static class IdentityValidation
{
    public static void CheckNewPassword(string? password, string field, Dictionary<string, string[]> errors)
    {
        if (string.IsNullOrEmpty(password))
            errors[field] = [FieldErrorCodes.Required];
        else if (password.Length < RegisterRequest.MinPasswordLength)
            errors[field] = [FieldErrorCodes.TooShort];
        else if (password.Length > RegisterRequest.MaxPasswordLength)
            errors[field] = [FieldErrorCodes.TooLong];
    }

    public static Dictionary<string, string[]> ValidateEmail(string? email)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(email))
            errors["email"] = [FieldErrorCodes.Required];
        else if (email.Trim().Length > RegisterRequest.MaxEmailLength)
            errors["email"] = [FieldErrorCodes.TooLong];
        else if (!IsValidEmail(email))
            errors["email"] = [FieldErrorCodes.InvalidFormat];
        return errors;
    }

    public static Dictionary<string, string[]> ValidateCode(string? email, string? code)
    {
        var errors = ValidateEmail(email);
        if (code is not { Length: 6 } || !code.All(char.IsAsciiDigit))
            errors["code"] = [FieldErrorCodes.InvalidFormat];
        return errors;
    }

    public static bool IsValidEmail(string email)
    {
        var trimmed = email.Trim();
        return MailAddress.TryCreate(trimmed, out var address) && address.Address == trimmed;
    }
}
