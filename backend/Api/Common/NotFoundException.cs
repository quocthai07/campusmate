namespace CampusMate.Api.Common;

/// <summary>Không tồn tại, hoặc là dữ liệu của người khác (QT-23). Phần xử lý lỗi chung trả 404.</summary>
public sealed class NotFoundException(string code = "not_found", string message = "Resource not found.") : Exception(message)
{
    public string Code { get; } = code;
}
