using Microsoft.AspNetCore.Diagnostics;

namespace CampusMate.Api.Common;

/// <summary>Đổi lỗi nghiệp vụ sang mã HTTP dạng ProblemDetails, kèm mã lỗi trong trường "code" (R-10, R-16).</summary>
public sealed class GlobalExceptionHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        (int Status, string Code, string Detail)? error = exception switch
        {
            NotFoundException notFound => (StatusCodes.Status404NotFound, notFound.Code, notFound.Message),
            ConflictException conflict => (StatusCodes.Status409Conflict, conflict.Code, conflict.Message),
            DomainException { Code: "invalid_google_token" or "invalid_refresh_token" } invalid =>
                (StatusCodes.Status401Unauthorized, invalid.Code, invalid.Message),
            DomainException { Code: "email_not_verified" } unverified =>
                (StatusCodes.Status403Forbidden, unverified.Code, unverified.Message),
            DomainException { Code: "file_too_large" } tooLarge =>
                (StatusCodes.Status413PayloadTooLarge, tooLarge.Code, tooLarge.Message),
            DomainException { Code: "rate_limited" } limited =>
                (StatusCodes.Status429TooManyRequests, limited.Code, limited.Message),
            DomainException { Code: "google_unavailable" or "email_unavailable" } unavailable =>
                (StatusCodes.Status503ServiceUnavailable, unavailable.Code, unavailable.Message),
            DomainException domain => (StatusCodes.Status400BadRequest, domain.Code, domain.Message),
            BadHttpRequestException { StatusCode: StatusCodes.Status413PayloadTooLarge } =>
                (StatusCodes.Status413PayloadTooLarge, "file_too_large", "File exceeds the 10 MB limit."),
            InvalidDataException invalidData when invalidData.Message.Contains("length limit", StringComparison.OrdinalIgnoreCase) =>
                (StatusCodes.Status413PayloadTooLarge, "file_too_large", "File exceeds the 10 MB limit."),
            BadHttpRequestException badRequest => (badRequest.StatusCode, "invalid_request_body", "The request body could not be read."),
            _ => null
        };

        // Lỗi khác để middleware ghi log và trả 500 dạng ProblemDetails.
        if (error is null)
            return false;

        var (status, code, detail) = error.Value;
        httpContext.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails =
            {
                Status = status,
                Detail = detail,
                Extensions = { ["code"] = code }
            }
        });
    }
}
