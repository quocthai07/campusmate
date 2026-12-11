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
- **Mobile** dùng React Native, Expo SDK 58, Expo Router và TypeScript, giao diện Blue Study và năm tab: Hôm nay, Lịch, Công việc, Môn học, Tập trung.

Mã hiện tại đã gắn endpoint **Identity, Subjects và Focus**: đăng ký/đăng nhập email, môn học/lịch lặp và Pomodoro/điểm/mốc quà. API tự áp dụng migration sẵn có khi khởi động ở môi trường Development. **Tasks, Materials và Reminders chưa có endpoint nghiệp vụ**; giao diện mẫu của các phần này chỉ đọc và có nhãn demo. Chưa có contract nhắc từ máy chủ nên chưa thể khẳng định luồng đồng bộ/đặt nhắc đã hoạt động. Bảng phía trên là phạm vi yêu cầu, không phải bảng nghiệm thu đã hoàn tất.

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
- [Chạy backend](backend/README.md): cấu hình PostgreSQL/JWT và API.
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
