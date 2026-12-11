namespace CampusMate.Api.Common;

/// <summary>Vi phạm quy tắc nghiệp vụ. Phần xử lý lỗi chung trả 400.</summary>
/// <param name="code">Mã lỗi cố định, snake_case, để frontend dịch sang ngôn ngữ hiển thị.</param>
/// <param name="message">Câu mô tả bằng tiếng Anh, dành cho lập trình viên.</param>
public class DomainException(string code, string message) : Exception(message)
{
    public string Code { get; } = code;
}

/// <summary>Dữ liệu xung đột với dữ liệu đã có, ví dụ email đã có tài khoản. Phần xử lý lỗi chung trả 409.</summary>
public sealed class ConflictException(string code, string message) : DomainException(code, message);
