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
- Ở đợt Blue Study, Tasks và Materials dùng giao diện mẫu phục vụ xem trước.
- Backend chưa có CORS cho web khác origin; bản web cần cấu hình server/proxy phù hợp nếu muốn nghiệm thu API thật trên trình duyệt.

Đọc [hướng dẫn phát triển](FRONTEND_GUIDE.md) và [quy tắc triển khai](rules/implementation_rules.md) trước khi nối các module còn thiếu.

## Reminders — 12/12/2026

`dotnet test backend/CampusMate.slnx` qua 12/12 bài với .NET SDK 10.0.405. Ba bài Reminders gọi endpoint qua TestServer và dùng SQLite trong bộ nhớ cùng các reader thật. Các ca gồm việc còn 5 giờ chỉ có mốc 2 giờ, dời hạn cập nhật giờ và giữ ID, loại việc đã hoàn thành, hạn chỉ có ngày tính lúc 23:59, lọc theo thời điểm thông báo, lịch học theo múi giờ tài khoản và dữ liệu tách giữa hai tài khoản. Bản kiểm tra này dùng xác thực dành cho TestServer. Trên môi trường kiểm tra Windows, đặt `Logging__EventLog__LogLevel__Default=None` để chạy bộ test khi tiến trình thiếu quyền ghi Event Log.

Mobile qua `npm run typecheck`, `npm run lint`, 11 bài của `npm test` và export bundle Android. Bốn ca riêng với API và Expo Notifications giả lập kiểm tra dời giờ theo cùng ID, giữ lịch khi mất mạng hoặc nhận dữ liệu sai, cập nhật đồng thời và hủy nhắc khi đăng xuất. Kiểm tra cấu hình Expo xác nhận quyền `SCHEDULE_EXACT_ALARM` trong cấu hình Android.

**Chờ nghiệm thu trên điện thoại Android.** ADB chưa thấy thiết bị kết nối. Dùng APK kết nối tới API và tài khoản thử để ghi kết quả từng ca sau.

1. **NT-06, tắt mạng.** Tạo một buổi học thử bắt đầu sau khoảng 35 phút để API sinh nhắc sau khoảng 5 phút. Cho mobile tải danh sách khi có mạng, cấp quyền thông báo, đóng ứng dụng bình thường và bật chế độ máy bay. Xác nhận nhận đúng một thông báo tên môn vào mốc đã đặt.
2. **NT-07, khởi động lại.** Đặt một nhắc mới còn đủ thời gian để khởi động, bật chế độ máy bay, khởi động lại và mở khóa điện thoại. Giữ máy ngoại tuyến, chờ báo mà chưa mở lại CampusMate. Expo khai báo quyền nhận sự kiện khởi động để phục hồi lịch nhắc. Android 12 trở lên có quyền báo thức chính xác riêng, có thể cấp từ mục Nhắc nhở trong Cài đặt của ứng dụng. [Tài liệu Expo Notifications SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/#permissions)
3. **NT-08, dời hạn.** Sửa hạn của công việc thử trong ứng dụng khi thiết bị có mạng. Đối chiếu rằng điện thoại bỏ giờ cũ và báo một lần vào giờ mới.

## Logo và Android Studio — 13/12/2026

- Đối chiếu tám SVG với bộ logo nguồn. Cập nhật icon launcher, adaptive icon, splash sáng/tối, favicon và dấu hiệu nhận diện trên màn hình đăng nhập, đăng ký và Hôm nay.
- Typecheck, lint, 11 bài test mobile và export bundle Android đều qua. Expo prebuild đã tạo `mobile/android` với package `com.campusmate.app`, tài nguyên icon và splash, cùng quyền `SCHEDULE_EXACT_ALARM`.
- Chờ build APK và chạy trên máy ảo. Máy kiểm tra đã có Android SDK Platform 37 và AVD Pixel, còn thiếu NDK `27.1.12297006` và Build-Tools `37.0.0`. [Cách chạy trong Android Studio](FRONTEND_GUIDE.md#chạy-bản-debug-bằng-android-studio)

## Kiểm tra sau khi hợp nhất `main` vào `Long`

- Backend qua 62/62 kiểm thử. Ca tích hợp Reminders dùng endpoint Tasks để tạo, dời hạn và hoàn thành công việc, rồi đối chiếu mốc nhắc, ID ổn định và múi giờ tài khoản.
- Mobile qua typecheck, lint, 20 bài của `npm test`, 4 bài Tasks chạy riêng và export bundle Android. Ca thông báo ngoại tuyến và sau khi khởi động lại vẫn chờ thử trên APK.

## Materials Mobile — 13/12/2026

- Đã nối `mobile/src/api/materials.ts` và màn chi tiết môn `SubjectMaterialsScreen` (thẻ Tài liệu: upload ≤ 10 MB, tải về bộ nhớ đệm & mở PDF/tệp hoặc xem ảnh trong app, xóa; thẻ Ghi chú: xem/thêm/sửa/xóa, giữ nội dung form khi lưu lỗi và khóa nút ghi khi ngoại tuyến).
- Chạy kiểm tra tự động trên `mobile/`: `npm run typecheck` qua, `npm run lint` qua (0 lỗi/cảnh báo), `npm test` qua 24/24 bài (gồm 4 bài unit test quy tắc `Materials`: kiểm tra form ghi chú, giới hạn 10 MB, xử lý HTTP 413 có/không có `code`, định dạng tên tệp cục bộ an toàn).
- **Chờ nghiệm thu trên máy ảo / APK thật**: kiểm tra upload PDF, xóa tệp PDF gốc trên máy ảo/điện thoại rồi mở lại từ app (NT-11), và thử trạng thái ngoại tuyến với backend Docker thật.
- Đã kiểm tra chuỗi tiếng Việt dạng dấu tách rời (NFD) và trường hợp thiếu dung lượng tệp bằng unit test. Cần thử trực tiếp Telex/VNI ở cả tiêu đề và nội dung, lưu khi mất mạng, thử lại sau khi kết nối và kiểm tra tệp tạm sau đăng xuất.

## Nhập tiếng Việt, lịch, công việc và tập trung — 14/12/2026

- Trong `mobile/`, `npm run typecheck` và `npm run lint` đạt. `npm test` đạt 36/36 bài, gồm cả Tasks, bộ chọn ngày giờ, kiểm tra hạn đã qua và trạng thái phiên Focus. Bộ test này chạy cục bộ. Kiểm tra thiết kế đạt 12 SVG và 40 cặp màu tương phản.
- Dùng APK debug trên máy ảo Android, Metro và API chạy với PostgreSQL, Mailpit tạm. Gõ Telex trên Gboard cho kết quả “Tiếng việt” ở trường tiêu đề công việc, giữ con trỏ và lưu được công việc bằng mẫu Hôm nay. Bộ chọn giờ cho phép chọn 21:03.
- Đếm được 16 màu môn. Mở lại môn đã lưu thấy đúng `#0F766E`. Chọn tiết 1–3 và lưu được lịch thứ Hai 06:30–09:00. Nhập `2026-12-19` trong lịch, chạm Áp dụng một lần khi bàn phím mở và thấy thứ Bảy 19/12.
- Đổi Focus từ 25 xuống 15 phút, chạm vòng tròn để bắt đầu, tạm dừng ở 14:32, chạy tiếp 3 giây và tạm dừng ở 14:29. Đã bỏ phiên thử. Chưa chạy hết một phiên để nghiệm thu cộng điểm trong vòng này.
- Khi API hết thời gian chờ, biểu mẫu sửa môn giữ mã vừa nhập. Bật chế độ máy bay thấy thông báo ngoại tuyến, nút Lưu môn bị khóa và bản nháp còn nguyên. Bật mạng lại và lưu thành công.
- Phạm vi kiểm tra thủ công là máy ảo Android với APK debug. Chưa thử bản release, máy thật hoặc bàn phím khác trong vòng này.

## Materials với cấu hình mặc định của Expo SDK 58 — 14/12/2026

- Trong `mobile/`, `npm run typecheck`, `npm run lint` và `npm test` đều đạt. 39/39 bài chạy cục bộ, trong đó có 3 bài mới về nội dung FormData, kiểm tra kích thước và dọn bản sao khi đọc hoặc gửi lỗi.
- Dùng APK debug trên Pixel_10_Pro_XL, Metro mặc định và API demo chạy với PostgreSQL, Mailpit cục bộ. Đã kiểm tra bundle dùng fetch mặc định của Expo. Không cần bật cờ chuyển sang React Native fetch.
- Đăng ký trên APK, nhận OTP qua Mailpit, xác thực thành công và đăng xuất. Tài khoản A thấy 3 môn, B thấy 0 môn. Kiểm tra API riêng xác nhận làm mới phiên thành công và phiên đã thu hồi trả 401.
- Tải `Thuc-hanh-07.pdf` (81.589 byte) từ trình chọn tệp trên Android. Xác nhận chưa có bản tải về theo ID tài liệu mới. Xóa bản gốc trong Downloads trước lần đầu mở, kiểm tra đường dẫn đã mất rồi bấm Mở tệp. Trình đọc PDF hiển thị đúng tiếng Việt và SHA-256 của bản tải về trùng bản gốc. Tài khoản B tải cùng ID nhận 404.
- APK tải thành công tệp 10.485.760 byte và chặn tệp 10.485.761 byte. Gửi trực tiếp qua API nhận 201 và 413 tương ứng. Kéo làm mới sau lỗi dung lượng và lỗi ngoại tuyến đều xóa thông báo cũ.
- Sau khi gửi thành công, từ chối tệp quá lớn hoặc mất mạng trong lúc chọn, cache `DocumentPicker` đều có 0 tệp. Ngoại tuyến vẫn đọc được ghi chú đã tải và nút ghi bị khóa. Trước đăng xuất có một bản PDF tải về và một tệp giả lập tải lên gián đoạn. Sau đăng xuất, cả hai thư mục cache đã được dọn. Ba tệp thử trong Downloads đã được khôi phục.
- Kiểm tra lại CRUD ghi chú Telex, lịch ngày và tuần, hạn công việc lúc 21:03, tiến độ 100% chờ xác nhận hoàn thành và bộ lọc. Phiên Focus 5 phút được cộng 5 điểm, mở mốc 10 điểm và giữ nguyên tổng điểm sau khi xác nhận tự thưởng.
