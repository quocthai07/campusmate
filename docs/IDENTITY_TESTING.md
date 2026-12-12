# Thử xác thực CampusMate trên API và máy ảo Android

Dùng PowerShell từ thư mục gốc `campusmate`. Mở Docker Desktop trước. Cách nhanh nhất để kiểm tra email là chạy mục 1 rồi mục 3. Đăng nhập Google cần thêm mục 4.

## 1. Khởi động API và tự kiểm tra

Trên máy đã có `backend/Api/.env` và `.pgpass` thì giữ nguyên hai file này. Nếu vừa clone repo, làm theo [cấu hình lần đầu](../backend/README.md#4-cấu-hình-lần-đầu) và giữ cấu hình SMTP cục bộ trong [file mẫu](../backend/Api/.env.example). Dùng cùng tên project Compose để tái sử dụng đúng volume PostgreSQL. Nếu đang chạy một project khác trên cổng 5432 hoặc 8080, kiểm tra bằng `docker compose ls` trước khi khởi động thêm.

```powershell
Push-Location backend/Api
docker compose -p campusmate-dev --profile dev-mail up -d --build --wait
docker compose -p campusmate-dev --profile dev-mail ps
Pop-Location
Invoke-RestMethod http://127.0.0.1:8080/health
node backend/Tests/Identity/identity-smoke.mjs
```

- Health trả `Healthy`. Ở Development, API tự chạy migration. Có 9 bảng gốc và 2 bảng mới là `EmailChallenge`, `LoginSession`, chưa tính bảng lịch sử EF. Không cần xóa database.
- [Script kiểm tra](../backend/Tests/Identity/identity-smoke.mjs) dùng Node.js, PostgreSQL và [Mailpit](https://mailpit.axllent.org/docs/install/docker/). Mỗi lần chạy tạo một tài khoản thử mới đuôi `@example.test`, đọc hai mã trong hộp thư cục bộ, kiểm tra 18 yêu cầu HTTP rồi đăng xuất. Dòng cuối bắt đầu bằng `PASS`. Script không cần tài khoản Google.
- Xem thư tại [Mailpit trên máy tính](http://localhost:8025). Môi trường này giữ thư tại máy, kể cả khi bạn nhập địa chỉ Gmail thật. Để gửi thư thật, cấu hình SMTP của nhóm với `Smtp__Host`, `Smtp__Port` (thường 587), `Smtp__EnableSsl=true`, `Smtp__From`, `Smtp__Username` và `Smtp__Password` ở môi trường riêng. Không chạy script Mailpit với SMTP thật.
- Sau khi nâng cấp, các phiên JWT 7 ngày cũ mất hiệu lực. Với tài khoản cũ, đăng nhập bằng đúng mật khẩu, bấm **Gửi lại mã** rồi xác thực email. Không cần đăng ký lại.

## 2. Thử từng API

Mở [Scalar](http://localhost:8080/scalar/v1) hoặc dùng [mẫu HTTP](../backend/Api/CampusMate.Api.http). Dùng email thử mới và mật khẩu tối thiểu 8 ký tự. Chỉ lưu biến riêng trong môi trường cá nhân của HTTP client. Không chụp, ghi log hay commit mật khẩu, OTP và token.

Các dòng dưới dùng `POST /api/v1/auth/` ghép với tên ở cột đầu. Riêng hồ sơ dùng `GET /api/v1/me`. Gửi JSON với các trường trong bảng. Trường `code` là chuỗi để giữ các số 0 ở đầu.

| Yêu cầu | Trường gửi | Kết quả mong đợi |
| --- | --- | --- |
| `register` | `fullName, email, password` | 201, `requiresEmailVerification=true`, chưa có token. Trùng email nhận 409. |
| `login` khi chưa xác thực | `email, password` | Đúng mật khẩu vẫn nhận 403 `email_not_verified`. |
| `resend-verification` nếu cần | `email` | Chờ 60 giây rồi gửi lại. 204 khi thành công, 429 khi bấm quá sớm. Dùng mã mới nhất. |
| `verify-email` | `email, code` | 200 kèm thông tin người dùng và cặp token. Mã sai, đã dùng, sai mục đích hoặc hết 10 phút nhận 400. Sau 5 lần nhập sai phải yêu cầu mã mới. |
| `GET /api/v1/me` | Header `Authorization: Bearer <accessToken>` | 200 và đúng tài khoản vừa xác thực. |
| `login` | `email, password` | 200, tạo phiên thứ hai. Sai mật khẩu 5 lần liên tiếp bị khóa đăng nhập bằng mật khẩu 15 phút. |
| `refresh` | `refreshToken` của phiên đầu | 200. Lưu cả hai token mới. Gửi lại refresh token cũ nhận 401. |
| `logout` | `refreshToken` mới nhất của phiên đầu | 204. Dùng access token phiên đầu gọi `/me` nhận 401. Phiên thứ hai vẫn hoạt động. |
| `forgot-password` | `email` | 204 kể cả địa chỉ chưa đăng ký. Lấy mã từ thư đặt lại mật khẩu của tài khoản đã có. Gửi liên tiếp trong 60 giây sẽ không tạo thư mới. |
| `reset-password` | `email, code, newPassword` | 204. Phiên thứ hai cũng bị thu hồi. Mật khẩu cũ nhận 401, mật khẩu mới đăng nhập được. |
| `google` | `idToken` do Google cấp cho Web Client ID của dự án | 200 nếu hợp lệ. Token sai nhận 401 khi đã cấu hình Google. Thiếu Client ID nhận 503. |

## 3. Chạy app trên Android Emulator

Trong Android Studio mở **Device Manager**, bật một máy ảo Android x86_64. Nếu thử Google, chọn system image có Google Play. Dùng một máy ảo tại một thời điểm. Bản debug và Expo Go cần Metro đang chạy. Dùng [mạng Android Emulator](https://developer.android.com/studio/run/emulator-networking) với hai cổng chuyển tiếp ADB để gọi API và Metro từ localhost của máy ảo.

```powershell
Set-Location mobile
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
& $adb devices
& $adb -e reverse tcp:8080 tcp:8080
& $adb -e reverse tcp:8081 tcp:8081
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:8080'
```

Nếu clone mới, chạy `npm.cmd ci` trong `mobile` một lần. Trên máy đã cài đúng thư viện có thể bỏ qua. Chọn **một** trong hai cách sau.

### A. Thử OTP và quên mật khẩu bằng Expo Go

```powershell
npx.cmd expo start --localhost --port 8081 --go --android
```

### B. Thử trên APK debug có Google SDK

Khi có sẵn file `mobile/.expo/campusmate-debug-x86_64.apk`, dùng ngay các lệnh bên dưới trong cùng cửa sổ PowerShell tại `mobile`. Nếu app đã cài, có thể bỏ qua dòng install.

```powershell
& $adb -e install -r .\.expo\campusmate-debug-x86_64.apk
npx.cmd expo start --localhost --port 8081
```

Mở **CampusMate** trong danh sách ứng dụng trên máy ảo. Nếu hiện `Unable to load script`, nhấn **Ctrl + M** trên máy ảo hoặc chạy lệnh sau ở terminal khác. Chọn **Change Bundle Location**, xóa toàn bộ địa chỉ cũ, nhập `127.0.0.1:8081`, bấm **Apply Changes** rồi mở lại app.

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -e shell input keyevent 82
```

File APK cục bộ không được đưa lên Git. Khi clone mới hoặc khi thêm thư viện native, có thể dựng lại trong `mobile` bằng [script Windows](../mobile/scripts/build-emulator.ps1). Script cần JDK 17, Android SDK 37, NDK 27.1.12297006 và CMake 3.22.1. Cài các gói còn thiếu bằng SDK Manager. Script tạo thư mục tạm có đường dẫn ngắn, chạy Expo prebuild và Gradle, sau đó chép APK vào `.expo`. Khi xong có thể xóa riêng thư mục tạm được in ra. Script này xử lý lỗi `build.ninja still dirty` và `Filename longer than 260 characters` gặp khi dựng dự án ở đường dẫn dài trên Windows.

```powershell
.\scripts\build-emulator.ps1
```

Đây là APK debug dành cho máy ảo x86_64, cần Metro. Khi phát hành cho điện thoại thật, dùng bản dựng phù hợp với CPU của điện thoại và cấu hình API HTTPS.

### Các thao tác nghiệm thu

1. Chọn **Đăng ký**, nhập họ tên, email mới dạng `sinhvien123@example.test` và mật khẩu từ 8 ký tự. Dùng [Mailpit](http://localhost:8025) trên máy tính để mở đúng thư của tài khoản này.
2. Nhập sai một mã 6 chữ số để thấy lỗi. Thử lại bằng mã đúng. Trang **Hôm nay** sẽ chào theo tên đã đăng ký. Muốn thử gửi lại, chờ đủ 60 giây trước khi nhập đúng mã.
3. Đóng hẳn app rồi mở lại. Phiên còn hiệu lực phải được khôi phục. Vào **Hôm nay → biểu tượng bánh răng → Đăng xuất**. Mở lại app phải thấy **Đăng nhập**.
4. Chọn **Quên mật khẩu?**, nhập email vừa đăng ký. Lấy mã từ **thư đặt lại mật khẩu** mới nhất, nhập mật khẩu mới và bấm **Lưu mật khẩu mới**. Đăng nhập lại bằng mật khẩu mới. Nếu còn đăng nhập trên thiết bị khác, mở lại app trên thiết bị đó khi có mạng để xác nhận phiên đã bị thu hồi.
5. Thử mất mạng tại màn hình đăng nhập. App giữ nội dung đang nhập và báo lỗi. Kết nối lại rồi gửi lại. Nếu đăng xuất khi ngoại tuyến, app xóa phiên trên máy nhưng không thể xác nhận thu hồi với server.
6. Để kiểm tra làm mới tự động, có thể tạm thêm `Jwt__AccessMinutes=1` vào `backend/Api/.env`, chạy lại Compose ở mục 1 rồi đăng nhập **mới**. Đóng hẳn app, chờ 65 giây và mở lại khi có mạng. Vào **Môn học** hoặc kéo làm mới **Hôm nay**. App phải tiếp tục tải dữ liệu mà không hỏi mật khẩu. Xóa cấu hình thử và chạy lại Compose để trở về 15 phút. Mỗi phiên có hạn tối đa 30 ngày kể từ khi đăng nhập.

Khi máy ảo khởi động lại, chạy lại hai lệnh `adb reverse`. Nếu app báo timeout, kiểm tra `/health`, chạy `& $adb -e reverse --list` và khởi động lại Metro sau khi đổi biến môi trường. Nếu email không tới, kiểm tra container `mailpit` và giá trị `Smtp__Host=mailpit` của Compose. Không thêm `/api/v1` vào URL cấu hình mobile.

## 4. Cấu hình Google trên Android

Làm theo [hướng dẫn Google của Expo](https://docs.expo.dev/guides/google-authentication/) và [cấu hình thư viện React Native Google Sign-In](https://react-native-google-signin.github.io/docs/setting-up/expo). Expo Go không có thư viện native này. Dùng APK của mục 3B và máy ảo có Google Play services.

1. Trong Google Cloud của nhóm, cấu hình màn hình đồng ý. Nếu ứng dụng ở trạng thái Testing, thêm tài khoản Google dùng để thử vào danh sách người dùng thử.
2. Tạo OAuth Client loại **Android** với package `com.campusmate.app` và SHA-1 của chứng thư ký APK cần thử. Xem SHA-1 bằng PowerShell trong `mobile`. Khi dùng bản phát hành có khóa ký khác, đăng ký đúng SHA-1 của bản đó.

   ```powershell
   $tools = Join-Path $env:LOCALAPPDATA 'Android\Sdk\build-tools\37.0.0'
   & "$tools\apksigner.bat" verify --print-certs .\.expo\campusmate-debug-x86_64.apk | Select-String 'SHA-1'
   ```

3. Trong cùng dự án Google Cloud, tạo OAuth Client loại **Web application**. Dùng cùng **Web Client ID** cho `Google__WebClientId` trong `backend/Api/.env` và `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` trong `mobile/.env`. Không dùng Android Client ID ở hai chỗ này. Không đưa client secret vào ứng dụng.
4. Chạy lại Compose ở mục 1, dừng và mở lại Metro. Trên Android, bấm **Tiếp tục với Google**. Nếu chưa có Web Client ID, nút được ẩn. Chọn một tài khoản Gmail hoặc Google Workspace đã xác minh. Máy chủ [kiểm tra ID token của Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) trước khi cấp phiên CampusMate.
5. Với địa chỉ đã xác thực qua OTP, tài khoản Google phải vào đúng hồ sơ và dữ liệu cũ. Với email chưa xác thực, liên kết Google sẽ bỏ mật khẩu cũ và thu hồi các phiên cũ. Kiểm tra thêm trường hợp hủy chọn tài khoản, app vẫn ở màn hình đăng nhập.

## 5. Chạy lại các test trong repo

Từ thư mục gốc, dùng .NET 10 và Node.js. Các test Identity trong bộ .NET giả lập người gửi email và Google. Script ở mục 1 kiểm tra thêm SMTP cục bộ và PostgreSQL thật.

```powershell
dotnet test backend/Tests/CampusMate.Tests.csproj
Push-Location mobile
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
Pop-Location
```

Khi không cần các dịch vụ nữa, chạy `docker compose -p campusmate-dev --profile dev-mail stop` trong `backend/Api`. Lệnh này giữ dữ liệu để dùng lại.
