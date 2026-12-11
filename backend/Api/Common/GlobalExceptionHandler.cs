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
            DomainException domain => (StatusCodes.Status400BadRequest, domain.Code, domain.Message),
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
