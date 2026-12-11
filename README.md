# CampusMate

CampusMate là đồ án cuối kỳ môn Phát triển ứng dụng trên thiết bị di động. Ứng dụng giúp sinh viên quản lý thời khóa biểu, bài tập, tài liệu và ghi chú theo môn học. Android là nền tảng nghiệm thu.

## Phạm vi bản nộp 12/12/2026

| Module | Chức năng theo đặc tả |
| --- | --- |
| Identity | Đăng ký và đăng nhập bằng email, đăng xuất, duy trì phiên bằng access token có hiệu lực 7 ngày. |
| Subjects | Quản lý môn học và lịch học lặp hằng tuần, xem thời khóa biểu theo ngày hoặc tuần. |
| Tasks | Quản lý công việc và bài tập, xem theo ngày, lọc theo trạng thái và theo dõi tiến độ theo môn. |
| Reminders | Nhắc trước giờ học và hạn chót. Các nhắc đã đặt trên điện thoại vẫn hoạt động khi mất mạng. |
| Materials | Ghi chú văn bản theo môn. Tải lên, mở và xóa tệp tối đa 10 MB. |
| Focus | Pomodoro, điểm tích lũy, mốc quà và xác nhận đã tự thưởng. |

Đăng nhập Google, làm mới phiên, đồng bộ Google Calendar, widget và chỉnh sửa dữ liệu ngoại tuyến thuộc các giai đoạn sau.

## Kiến trúc và trạng thái mã nguồn

- **Backend** dùng ASP.NET Core trên .NET 10. Kiến trúc thiết kế gồm sáu module trong một API, dùng EF Core và PostgreSQL. Máy chủ xử lý nghiệp vụ và lưu dữ liệu. API nghiệp vụ dùng tiền tố `/api/v1` theo thiết kế.
- **Frontend** dùng React Native, Expo SDK 58, Expo Router và TypeScript. Ứng dụng hiển thị dữ liệu từ API và đặt lịch nhắc với hệ điều hành.

Nhánh `subjects/integration` có hai tab Môn học và Thời khóa biểu kết nối với API dùng chung và PostgreSQL. API tự áp dụng migration sẵn có khi khởi động ở môi trường Development. Các mục còn lại trong bảng là phạm vi dự kiến của bản nộp.

```text
campusmate/
├── backend/
│   ├── Api/                   # Dự án CampusMate.Api
│   │   ├── Common/            # Hạ tầng dùng chung
│   │   ├── Modules/           # Sáu module nghiệp vụ
│   │   └── Persistence/       # Cấu hình lưu trữ
│   └── CampusMate.slnx
└── mobile/
    ├── assets/
    └── src/
        ├── app/              # Route và layout của Expo Router
        ├── components/       # Thành phần giao diện dùng lại
        ├── navigation/       # Điều hướng theo nền tảng
        └── screens/          # Giao diện theo màn hình
```

## Chạy trên máy phát triển

### Công cụ cần có

- .NET SDK 10.
- Node.js 22.13+ thuộc dòng 22, 24.3+ thuộc dòng 24, hoặc dòng 26, cùng npm.
- Android Studio và máy ảo Android, hoặc điện thoại Android có Expo Go tương thích với SDK của dự án.

### Khởi động backend

Từ thư mục gốc, chạy dự án API trực tiếp.

```powershell
dotnet dev-certs https --trust
dotnet run --project backend/Api/CampusMate.Api.csproj --launch-profile https
```

Khi API đang chạy, mở [tài liệu OpenAPI trên localhost](https://localhost:7124/openapi/v1.json).

### Khởi động frontend

Mở terminal thứ hai tại thư mục gốc.

```powershell
cd mobile
npm ci
npm start
```

Trên điện thoại, mở Expo Go và quét mã QR khi điện thoại và máy tính cùng mạng Wi-Fi. Với máy ảo, khởi động máy từ Android Studio rồi nhấn `a` trong terminal Expo. Bạn cũng có thể dùng `npm run android` để khởi động Expo và mở ứng dụng trên Android.

### Chạy thử Subjects trên Android qua ADB

Cấu hình chuỗi kết nối PostgreSQL local bằng `ConnectionStrings__Postgres` theo [hướng dẫn backend](backend/README.md). Chạy từ thư mục gốc trong PowerShell.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:SubjectsPreview__Enabled = 'true'
dotnet run --project backend/Api/CampusMate.Api.csproj --no-launch-profile --urls http://127.0.0.1:5184
```

Trong terminal thứ hai, kết nối máy ảo hoặc điện thoại Android qua ADB.

```powershell
adb reverse tcp:5184 tcp:5184
adb reverse tcp:8084 tcp:8084
cd mobile
npm ci
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:5184'
$env:EXPO_PUBLIC_SUBJECTS_PREVIEW = '1'
npm start -- --localhost --port 8084 --android --go
```

Mở tab **Môn học** để thêm môn và lịch lặp, rồi chuyển sang **Thời khóa biểu** để xem theo ngày hoặc tuần. Phiên demo chỉ được cấp khi bật cấu hình Development và gọi API qua loopback. Bản dùng chung cần phiên do luồng đăng nhập của Identity cấp.

## Kiểm tra trước khi gửi pull request

| Thư mục chạy | Lệnh | Mục đích |
| --- | --- | --- |
| Thư mục gốc | `dotnet build backend/Api/CampusMate.Api.csproj` | Biên dịch API |
| Thư mục gốc | `dotnet test backend/CampusMate.slnx` | Kiểm tra API Subjects và lịch lặp |
| `mobile/` | `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `mobile/` | `npm run lint` | Kiểm tra quy tắc mã nguồn |

Khi các tính năng tương ứng sẵn sàng, nghiệm thu trên APK và máy chủ HTTPS. Các bài kiểm tra chính của Identity và Materials gồm đăng nhập trên điện thoại thật, tạo cơ sở dữ liệu mới từ migration, mở PDF sau khi xóa tệp gốc trên điện thoại và xác nhận tài khoản khác nhận HTTP `404` khi yêu cầu tải tệp.

## Nhóm tác giả

Đổng Quốc Thái

Trần Nguyễn Xuân Sơn

Nguyễn Hoàng Long

Nguyễn Phạm Lê Thảo Nguyên

Đặng Nhật Tinh
