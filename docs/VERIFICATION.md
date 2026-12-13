# Kiểm tra giao diện Blue Study — 11/12/2026

Bản ghi này phân biệt kiểm tra giao diện và tích hợp HTTP giả lập với nghiệm thu trên APK, máy chủ và database thật.

## Đã kiểm tra

| Phần | Kết quả |
| --- | --- |
| `npm run typecheck` | Qua |
| `npm run lint` | Qua, không lỗi/cảnh báo ESLint |
| `npm test` | 11 trường hợp qua: 8 lịch/ngày/tiết/lưới Subjects, 3 timer Focus |
| Export bundle Android | Qua; chỉ đưa 4 font Inter được dùng vào bundle |
| Export bundle web | Qua |
| SVG/theme | 12 SVG hợp lệ, 40 cặp màu semantic đạt ngưỡng đã khai báo; script thiết kế đọc trực tiếp nguồn token trong mobile |
| Gộp tài liệu/thiết kế | 67 liên kết Markdown cục bộ hợp lệ; không còn đường dẫn thiết kế cũ. Tạo lại SVG/manifest/báo cáo từ nguồn token duy nhất cho kết quả giống hệt trước khi gộp |
| Giao diện web | Đã bấm qua 5 tab, đăng nhập/demo, chi tiết môn, tài liệu/ghi chú mẫu, form công việc, mốc quà, sáng/tối và đăng xuất |
| Bố cục | Các màn chính xem ở 412 × 892; Home thử thêm 375 × 812 và 892 × 412, không tràn ngang toàn trang |

Các bài kiểm tra lịch học bảo vệ múi giờ tài khoản, ngày hợp lệ, tiết học, khoảng nghỉ, giờ hiện tại và chia cột khi trùng lịch. Test Focus bảo vệ thời gian chạy khi về từ nền, pause/resume, thời lượng/điểm chốt lúc bắt đầu và payload giữ nguyên mã phiên.

## HTTP giả lập theo contract backend

Trình duyệt đã được kiểm tra bằng phản hồi giả lập khớp `IdentityContracts`, `SubjectContracts` và `FocusContracts` trong source backend:

- Đăng nhập sai hiển thị lỗi chung và giữ ô nhập; đăng nhập đúng chuyển vào ứng dụng.
- 30 request được bảo vệ gửi Bearer token; token không nằm trong browser localStorage.
- Tạo môn lỗi rồi thử lại: giữ nội dung và chỉ báo thành công sau phản hồi thành công.
- Tắt mạng: đọc lại cache, khóa ghi, giữ nguyên thời điểm cache gốc.
- Cài đặt tập trung: chặn thời lượng dưới 5 phút, lưu giá trị hợp lệ qua API.
- Xác nhận mốc quà: hiển thị trạng thái từ phản hồi máy chủ, không trừ tổng điểm.
- Đăng xuất: xóa cache theo tài khoản và quay lại màn đăng nhập.

Đây là kiểm tra code frontend ở ranh giới HTTP, **không phải** kiểm thử backend/PostgreSQL đang chạy hay xác minh JWT thật trên máy chủ.

## Ảnh tham chiếu từ ứng dụng

Ảnh dưới đây được chụp từ bản web chạy code React Native, với nhãn dữ liệu mẫu; không phải ảnh APK hoặc bản SVG render:

- [Home sáng](previews/mobile-home-blue.png)
- [Home tối](previews/mobile-home-dark.png)
- [Tập trung](previews/mobile-focus-blue.png)

## Phần cần nghiệm thu riêng

- Chạy đăng ký/đăng nhập, Subjects và Focus với cấu hình database/JWT thật theo [backend README](../backend/README.md).
- Kiểm tra trên thiết bị Android thật: SecureStore, SQLite cache, xoay màn hình, bàn phím, TalkBack, cỡ chữ hệ thống và khôi phục sau khi đóng ứng dụng.
- Tasks và Materials chưa có endpoint nghiệp vụ. Giao diện mẫu của hai module chỉ phục vụ xem trước.
- Backend chưa có CORS cho web khác origin; bản web cần cấu hình server/proxy phù hợp nếu muốn nghiệm thu API thật trên trình duyệt.

Đọc [hướng dẫn phát triển](FRONTEND_GUIDE.md) và [quy tắc triển khai](rules/implementation_rules.md) trước khi nối các module còn thiếu.

## Reminders — 12/12/2026

`dotnet test backend/CampusMate.slnx` qua 12/12 bài với .NET SDK 10.0.405. Ba bài Reminders gọi endpoint qua TestServer và dùng SQLite trong bộ nhớ cùng các reader thật. Các ca gồm việc còn 5 giờ chỉ có mốc 2 giờ, dời hạn cập nhật giờ và giữ ID, loại việc đã hoàn thành, hạn chỉ có ngày tính lúc 23:59, lọc theo thời điểm thông báo, lịch học theo múi giờ tài khoản và dữ liệu tách giữa hai tài khoản. Bản kiểm tra này dùng xác thực dành cho TestServer. Trên môi trường kiểm tra Windows, đặt `Logging__EventLog__LogLevel__Default=None` để chạy bộ test khi tiến trình thiếu quyền ghi Event Log.

Mobile qua `npm run typecheck`, `npm run lint`, 11 bài của `npm test` và export bundle Android. Bốn ca riêng với API và Expo Notifications giả lập kiểm tra dời giờ theo cùng ID, giữ lịch khi mất mạng hoặc nhận dữ liệu sai, cập nhật đồng thời và hủy nhắc khi đăng xuất. Kiểm tra cấu hình Expo xác nhận quyền `SCHEDULE_EXACT_ALARM` trong cấu hình Android.

**Chờ nghiệm thu trên điện thoại Android.** ADB chưa thấy thiết bị kết nối. Dùng APK kết nối tới API và tài khoản thử để ghi kết quả từng ca sau.

1. **NT-06, tắt mạng.** Tạo một buổi học thử bắt đầu sau khoảng 35 phút để API sinh nhắc sau khoảng 5 phút. Cho mobile tải danh sách khi có mạng, cấp quyền thông báo, đóng ứng dụng bình thường và bật chế độ máy bay. Xác nhận nhận đúng một thông báo tên môn vào mốc đã đặt.
2. **NT-07, khởi động lại.** Đặt một nhắc mới còn đủ thời gian để khởi động, bật chế độ máy bay, khởi động lại và mở khóa điện thoại. Giữ máy ngoại tuyến, chờ báo mà chưa mở lại CampusMate. Expo khai báo quyền nhận sự kiện khởi động để phục hồi lịch nhắc. Android 12 trở lên có quyền báo thức chính xác riêng, có thể cấp từ mục Nhắc nhở trong Cài đặt của ứng dụng. [Tài liệu Expo Notifications SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/#permissions)
3. **NT-08, dời hạn.** Nhánh hiện tại cần dữ liệu TaskItem có sẵn để thử, vì mobile chưa có API ghi Tasks. Với dữ liệu thử, đổi hạn khi thiết bị có mạng và mở lại ứng dụng để đồng bộ. Đối chiếu rằng điện thoại bỏ giờ cũ và báo một lần vào giờ mới. Khi API Tasks sẵn sàng, lặp lại từ thao tác sửa trên mobile.

## Logo và Android Studio — 13/12/2026

- Đối chiếu tám SVG với bộ logo nguồn. Cập nhật icon launcher, adaptive icon, splash sáng/tối, favicon và dấu hiệu nhận diện trên màn hình đăng nhập, đăng ký và Hôm nay.
- Typecheck, lint, 11 bài test mobile và export bundle Android đều qua. Expo prebuild đã tạo `mobile/android` với package `com.campusmate.app`, tài nguyên icon và splash, cùng quyền `SCHEDULE_EXACT_ALARM`.
- Chờ build APK và chạy trên máy ảo. Máy kiểm tra đã có Android SDK Platform 37 và AVD Pixel, còn thiếu NDK `27.1.12297006` và Build-Tools `37.0.0`. [Cách chạy trong Android Studio](FRONTEND_GUIDE.md#chạy-bản-debug-bằng-android-studio)
