# Kiểm tra Identity — 12/12/2026

Các bước chạy lại nằm trong [hướng dẫn thử API và máy ảo Android](IDENTITY_TESTING.md).

| Phần | Kết quả |
| --- | --- |
| Backend .NET 10 | 48/48 test qua trong container SDK Linux, gồm 12 test HTTP Identity dùng SQLite, bộ gửi thư và bộ xác minh Google giả lập. Có kiểm tra mã sai, hết hạn, dùng lại, phân biệt mục đích, giới hạn gửi lại, khóa đăng nhập, lỗi gửi thư và ghép tài khoản. |
| EF Core và PostgreSQL | Không còn thay đổi mô hình chưa có migration. Đã khởi tạo database trống với 11 bảng nghiệp vụ gồm 9 bảng gốc, `EmailChallenge` và `LoginSession`. |
| API Docker và Mailpit | 18 yêu cầu HTTP qua với hai phiên của cùng một người dùng. Đã thử OTP qua SMTP cục bộ, làm mới, từ chối refresh token cũ, thu hồi từng phiên và thu hồi mọi phiên khi đặt lại mật khẩu. |
| Mobile | Typecheck và lint qua. 17/17 test qua gồm 6 test quản lý phiên, 8 Subjects và 3 Focus. |
| Expo Go, máy ảo Pixel 10 Pro XL | Đăng ký, đọc OTP từ Mailpit, xác thực vào Hôm nay, đăng xuất, quên mật khẩu, nhập mã mới, đặt lại mật khẩu, đăng nhập lại, đóng và mở lại để kiểm tra khôi phục phiên. |
| APK debug x86_64, cùng máy ảo | Dựng được qua `mobile/scripts/build-emulator.ps1`. Đã thử đăng ký và xác thực. Với API thử có JWT 1 phút, đóng ứng dụng đến khi JWT hết hạn rồi mở lại vẫn vào Hôm nay và bản ghi phiên trong PostgreSQL được cập nhật. Đăng xuất xóa phiên. Thử sai mật khẩu vẫn giữ email và che mật khẩu. Bật chế độ máy bay hiển thị cảnh báo ngoại tuyến. |

Máy ảo dùng `adb reverse` cho API và Metro. Kết nối trực tiếp đến `10.0.2.2` từ app đã bị timeout trên máy này. API chính giữ JWT 15 phút và phiên 30 ngày. Windows chặn nạp DLL khi chạy test .NET trực tiếp nên kết quả backend ở trên lấy từ Docker.

Chưa thử với Google OAuth và SMTP ngoài bằng tài khoản thật, điện thoại vật lý hoặc bản phát hành kết nối máy chủ HTTPS. APK debug cần Metro. Các kết quả bên dưới ghi lại đợt kiểm tra giao diện trước khi nâng cấp Identity.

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
- Tasks, Materials và Reminders chưa có endpoint nghiệp vụ. Giao diện mẫu của chúng không chứng minh các thao tác lưu/tải tệp/đặt nhắc đã hoạt động. `refreshReminders` giữ nguyên các nhắc đã đặt và trả trạng thái chưa sẵn sàng; không tự tính danh sách nhắc ở client.
- Backend chưa có CORS cho web khác origin; bản web cần cấu hình server/proxy phù hợp nếu muốn nghiệm thu API thật trên trình duyệt.

Đọc [hướng dẫn phát triển](FRONTEND_GUIDE.md) và [quy tắc triển khai](rules/implementation_rules.md) trước khi nối các module còn thiếu.
