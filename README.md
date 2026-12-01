# CampusMate Backend

CampusMate là đồ án môn **Phát triển ứng dụng trên thiết bị di động (2611COMP130401)** của nhóm WinNux. Ứng dụng Android hướng tới việc giúp sinh viên quản lý môn học, thời khóa biểu và hạn nộp bài.

Repo này chứa backend của CampusMate, xây dựng bằng **C#**, **ASP.NET Core Web API** và **.NET 10**. Backend cung cấp REST API cho ứng dụng Android.

## Frontend

Mã nguồn ứng dụng Android nằm trong repo riêng. [CampusMate Mobile]()

## Yêu cầu môi trường

- **.NET 10 SDK** để build và chạy backend.
- **Git** để clone và quản lý mã nguồn.
- **Visual Studio Code** với extension **C# Dev Kit** để phát triển.

Kiểm tra SDK đã cài bằng `dotnet --list-sdks`. Danh sách cần có một phiên bản `10.0.x`.

## Cấu trúc thư mục

| Đường dẫn | Vai trò |
| --- | --- |
| `CampusMate.Backend.slnx` | Solution của backend |
| `global.json` | Cấu hình phiên bản .NET SDK |
| `src/CampusMate.Api/` | Project ASP.NET Core Web API |
| `src/CampusMate.Api/Controllers/` | Các controller nhận HTTP request và trả response |
| `src/CampusMate.Api/Program.cs` | Đăng ký controller, OpenAPI và cấu hình ứng dụng |
| `src/CampusMate.Api/appsettings.json` | Cấu hình chung của API |
| `src/CampusMate.Api/appsettings.Development.json` | Cấu hình cho môi trường Development |
| `src/CampusMate.Api/Properties/launchSettings.json` | Profile và địa chỉ chạy local |

## Cấu hình và chạy local

Clone repo rồi mở terminal tại thư mục chứa `CampusMate.Backend.slnx`.

```powershell
git clone https://github.com/BACKEND_OWNER/campusmate-backend.git
cd campusmate-backend
```

Profile `http` nằm trong `src/CampusMate.Api/Properties/launchSettings.json`. Nếu cần đổi cổng, sửa giá trị `applicationUrl` trong profile này.

```powershell
dotnet restore CampusMate.Backend.slnx
dotnet run --project src/CampusMate.Api --launch-profile http
```

Lấy địa chỉ sau `Now listening on` trong terminal rồi thêm `/openapi/v1.json` để xem tài liệu API. Ví dụ, nếu API chạy tại `http://127.0.0.1:5080`, mở `http://127.0.0.1:5080/openapi/v1.json`.

Bấm `Ctrl+C` trong terminal để dừng API.

## Phát triển tính năng

1. Tạo nhánh theo tính năng, ví dụ `feature/course-api`.
2. Thêm endpoint trong `Controllers/`. Khi cần kiểu dữ liệu riêng cho request hoặc response, tạo DTO trong `Contracts/`.
3. Chạy `dotnet build CampusMate.Backend.slnx`, sau đó chạy API và kiểm tra endpoint.
4. Mở pull request vào `main`. Nếu thay đổi API, ghi rõ đường dẫn, request và response để nhóm frontend cập nhật.

## Tác giả

Nhóm WinNux