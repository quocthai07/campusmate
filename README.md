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

Mã nguồn hiện tại có khung API với OpenAPI trong môi trường Development và hai màn hình mẫu Home, Explore. Bảng trên mô tả phạm vi dự kiến. PostgreSQL, migration, API nghiệp vụ và luồng APK kết nối máy chủ sẽ được bổ sung trong quá trình triển khai.

```text
campusmate/
├── backend/
│   ├── Api/                   # Dự án CampusMate.Api
│   │   ├── Common/            # Hạ tầng dùng chung
│   │   ├── Modules/           # Sáu module nghiệp vụ
│   │   └── Persistence/       # Cấu hình lưu trữ
│   └── CampusMate.slnx
└── frontend/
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
cd frontend
npm ci
npm start
```

Trên điện thoại, mở Expo Go và quét mã QR khi điện thoại và máy tính cùng mạng Wi-Fi. Với máy ảo, khởi động máy từ Android Studio rồi nhấn `a` trong terminal Expo. Bạn cũng có thể dùng `npm run android` để khởi động Expo và mở ứng dụng trên Android.

## Kiểm tra trước khi gửi pull request

| Thư mục chạy | Lệnh | Mục đích |
| --- | --- | --- |
| Thư mục gốc | `dotnet build backend/Api/CampusMate.Api.csproj` | Biên dịch API |
| `frontend/` | `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `frontend/` | `npm run lint` | Kiểm tra quy tắc mã nguồn |

Khi các tính năng tương ứng sẵn sàng, nghiệm thu trên APK và máy chủ HTTPS. Các bài kiểm tra chính của Identity và Materials gồm đăng nhập trên điện thoại thật, tạo cơ sở dữ liệu mới từ migration, mở PDF sau khi xóa tệp gốc trên điện thoại và xác nhận tài khoản khác nhận HTTP `404` khi yêu cầu tải tệp.

## Nhóm tác giả

Đổng Quốc Thái

Trần Nguyễn Xuân Sơn

Nguyễn Hoàng Long

Nguyễn Phạm Lê Thảo Nguyên

Đặng Nhật Tinh
