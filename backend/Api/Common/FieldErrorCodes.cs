namespace CampusMate.Api.Common;

/// <summary>Mã lỗi của từng ô nhập, dùng chung cho mọi module. Frontend dịch các mã này sang câu hiển thị.</summary>
public static class FieldErrorCodes
{
    public const string Required = "required";
    public const string TooShort = "too_short";
    public const string TooLong = "too_long";
    public const string InvalidFormat = "invalid_format";
    public const string InvalidValue = "invalid_value";
}
