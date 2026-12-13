# CampusMate

CampusMate là đồ án cuối kỳ môn Phát triển ứng dụng trên thiết bị di động. Ứng dụng giúp sinh viên quản lý thời khóa biểu, bài tập, tài liệu và ghi chú theo môn học. Android là nền tảng nghiệm thu.

## Phạm vi bản nộp 12/12/2026

| Module | Chức năng theo đặc tả |
| --- | --- |
| Identity | Đăng ký, đăng nhập bằng email, giữ phiên và đăng xuất. |
| Subjects | Quản lý môn học và lịch học lặp hằng tuần, xem thời khóa biểu theo ngày hoặc tuần. |
| Tasks | Quản lý công việc và bài tập, xem theo ngày, lọc theo trạng thái và theo dõi tiến độ theo môn. |
| Reminders | Nhắc trước giờ học và hạn chót. Các nhắc đã đặt trên điện thoại vẫn hoạt động khi mất mạng. |
| Materials | Ghi chú văn bản theo môn. Tải lên, mở và xóa tệp tối đa 10 MB. |
| Focus | Pomodoro, điểm tích lũy, mốc quà và xác nhận đã tự thưởng. |

**Identity mở rộng** bổ sung xác thực email và đặt lại mật khẩu bằng OTP, đăng nhập Google trên Android và làm mới phiên. Access token mặc định có hiệu lực 15 phút, refresh token có thời hạn 30 ngày. Tài khoản email tạo trước bản nâng cấp cần xác thực địa chỉ khi đăng nhập lại. Xem [hướng dẫn thử Identity trên API và máy ảo Android](docs/IDENTITY_TESTING.md).

Đồng bộ Google Calendar, widget và chỉnh sửa dữ liệu ngoại tuyến thuộc các giai đoạn sau.

## Kiến trúc và trạng thái mã nguồn

- **Backend** dùng ASP.NET Core trên .NET 10. Kiến trúc thiết kế gồm sáu module trong một API, dùng EF Core và PostgreSQL. Máy chủ xử lý nghiệp vụ và lưu dữ liệu. API nghiệp vụ dùng tiền tố `/api/v1` theo thiết kế.
- **Mobile** dùng React Native, Expo SDK 58, Expo Router và TypeScript, giao diện Blue Study và năm tab: Hôm nay, Lịch, Công việc, Môn học, Tập trung.

API đã gắn các endpoint của **Identity, Subjects, Tasks, Materials, Focus và Reminders**. Mobile lấy danh sách nhắc 14 ngày từ API và đặt thông báo cục bộ. Giao diện Materials hiện ở chế độ xem mẫu. Khi khởi động ở Development, API áp dụng migration ban đầu gồm 9 bảng và migration Identity bổ sung 2 bảng lưu mã xác thực và phiên đăng nhập. Kết quả kiểm tra được ghi ở [VERIFICATION.md](docs/VERIFICATION.md).

```text
campusmate/
├── backend/
│   ├── Api/                   # Dự án CampusMate.Api
│   │   ├── Common/            # Hạ tầng dùng chung
│   │   ├── Modules/           # Sáu module nghiệp vụ
│   │   └── Persistence/       # Cấu hình lưu trữ
│   └── CampusMate.slnx
├── docs/
│   ├── README.md              # Mục lục tài liệu
│   ├── FRONTEND_GUIDE.md      # Hướng dẫn cho thành viên và AI
│   ├── VERIFICATION.md        # Kết quả kiểm tra
│   ├── design/                # SVG, quy tắc và script thiết kế
│   └── rules/                # Bản sao đặc tả và quy tắc trong repository
└── mobile/
    ├── assets/
    └── src/
        ├── app/              # Root Stack và năm route trong (tabs)
        ├── api/              # Mọi lời gọi máy chủ
        ├── components/       # UI và icon dùng chung
        ├── features/         # auth, subjects, tasks, reminders, materials, focus
        └── theme/            # Token Blue Study
```

## Bắt đầu làm việc

- [Tài liệu chung](docs/README.md): mục lục duy nhất cho phát triển, thiết kế và kiểm tra.
- [Chạy backend](backend/README.md) với PostgreSQL, JWT và hộp thư thử nghiệm Mailpit.
- [Chạy mobile](docs/FRONTEND_GUIDE.md#2-chạy-sau-khi-clone): Android Studio, URL API, demo và web.
- [Thiết kế/Figma](docs/design/README.md): SVG và cách tạo lại từ nguồn token chung.
- [Kiểm tra đã thực hiện](docs/VERIFICATION.md): kết quả và phần cần nghiệm thu tiếp.

AI đọc [AGENTS.md](AGENTS.md), sau đó hướng dẫn của thư mục đang sửa. Cách làm frontend, contract và checklist PR được duy trì tại [FRONTEND_GUIDE.md](docs/FRONTEND_GUIDE.md).

## Nhóm tác giả

Đổng Quốc Thái

Trần Nguyễn Xuân Sơn

Nguyễn Hoàng Long

Nguyễn Phạm Lê Thảo Nguyên

Đặng Nhật Tinh
