# CampusMate – Backend

API của ứng dụng CampusMate, viết bằng ASP.NET Core (.NET 10) và PostgreSQL. Toàn bộ backend nằm trong một project `CampusMate.Api`, chia module theo thư mục.

> Khi thay đổi cấu hình hoặc cách chạy, cập nhật hướng dẫn này cùng mã nguồn.

## 1. Trạng thái hiện tại

**Đã có trong mã nguồn**

- `GET /health`: kiểm tra API và kết nối tới PostgreSQL.
- `GET /openapi/v1.json`: tài liệu OpenAPI (chỉ ở môi trường Development).
- Khi chạy ở Development, API tự áp dụng các migration. `Initialize` tạo 9 bảng. `IdentitySessionsAndEmailVerification` cập nhật `User` và thêm `EmailChallenge`, `LoginSession`. Tổng cộng có 11 bảng nghiệp vụ, ngoài bảng lịch sử EF Core.
- Identity hỗ trợ đăng ký, xác thực email, đăng nhập bằng mật khẩu hoặc Google, đặt lại mật khẩu, làm mới phiên, đăng xuất và đọc hồ sơ. Xem [hướng dẫn thử API và máy ảo Android](../docs/IDENTITY_TESTING.md) cùng [các request mẫu](Api/CampusMate.Api.http).
- Subjects: danh sách/chi tiết/thêm/sửa/xóa môn, ảnh hưởng khi xóa, lịch lặp theo môn và `GET /api/v1/sessions` cho buổi học. Có test API Subjects và quy tắc sinh lịch.
- Focus: cài đặt thời lượng/điểm, ghi nhận phiên, tổng điểm, quản lý và xác nhận mốc quà. Các endpoint đã được gắn qua `Endpoints.cs`, service đã có triển khai.
- Tasks hỗ trợ danh sách, thêm, sửa, xóa, hoàn thành, mở lại và tiến độ theo môn. `ITaskReader` cung cấp hạn chót của công việc cho Reminders.
- Reminders — `GET /api/v1/reminders?days=14` yêu cầu đăng nhập. API trả một mảng theo thứ tự thời điểm nhắc, gồm `id`, `kind` (`task` hoặc `class`), `title`, `triggerAtUtc` và các trường tham chiếu `taskId`, `subjectId`, `scheduleId`, `occurrenceDate`. `days` mặc định là 14 và nhận giá trị từ 1 đến 14. Khoảng tính bắt đầu sau thời điểm gọi API và gồm mốc cuối khoảng. Các mốc được tính từ hạn công việc và lịch học theo múi giờ tài khoản.
- Materials: CRUD ghi chú theo môn (`/api/v1/subjects/{id}/notes`, `/api/v1/notes/{id}`) và danh sách/tải lên/xem thông tin/tải xuống/xóa tài liệu tối đa 10 MB (`/api/v1/subjects/{id}/documents`, `/api/v1/documents/{id}`, `/api/v1/documents/{id}/download`). Tệp lưu trên đĩa theo tên máy chủ sinh trong volume `uploads_data` (`/data/uploads` trong Docker, mặc định `uploads` khi chạy `dotnet run`).

- Chưa cấu hình CORS cho trình duyệt gọi khác origin. Mobile native có thể gọi API theo cấu hình mạng; bản web cần xử lý server/proxy riêng.

Trạng thái trên nói về mã hiện có, không thay thế nghiệm thu endpoint với cấu hình PostgreSQL/JWT thật hoặc kiểm tra APK/điện thoại.

## 2. Cần cài trước

| Công cụ | Phiên bản | Kiểm tra |
|---|---|---|
| .NET SDK | 10.x | `dotnet --version` |
| Docker và Docker Compose v2 | bản mới | `docker compose version` |
| dotnet-ef (chỉ người tạo migration) | 10.0.16 | `dotnet ef --version` |

Cài dotnet-ef:

```bash
dotnet tool install --global dotnet-ef --version 10.0.16
```

## 3. Cấu trúc thư mục

```text
backend/
├── CampusMate.slnx
└── Api/
    ├── Program.cs              # khởi động, gắn endpoint, tự migrate khi Development
    ├── DependencyInjection.cs  # đăng ký service của các module
    ├── Common/                 # IUserOwned
    ├── Modules/                # Identity, Subjects, Tasks, Reminders, Materials, Focus
    ├── Persistence/            # AppDbContext và Migrations
    ├── appsettings.json
    ├── compose.yaml
    ├── Dockerfile
    ├── .env.example
    └── .pgpass.example
```

## 4. Cấu hình lần đầu

Làm một lần sau khi clone:

```bash
cd backend/Api
cp .env.example .env
cp .pgpass.example .pgpass
```

Rồi sửa hai file vừa tạo:

- `.pgpass` chứa một dòng duy nhất là mật khẩu PostgreSQL của máy bạn.
- `.env`: sửa dòng `PGPASS=` thành **đúng mật khẩu đó**; đặt `Jwt__SigningKey` thành khóa ngẫu nhiên ít nhất 32 ký tự. Giữ cùng khóa giữa các lần chạy nếu muốn token đã cấp còn hiệu lực.

Có thể tạo khóa bằng `openssl rand -base64 48`, hoặc bằng PowerShell:

```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

Lưu giá trị vừa tạo vào `.env` của riêng máy. Không dùng giá trị placeholder trong `.env.example` làm khóa thật và không commit khóa.

Hai file này dùng để làm gì:

- `.pgpass`: container Postgres đọc file này ở **lần khởi động đầu tiên** để tạo user `campus_mate_user` và database `campus_mate`.
- `.env`: container backend đọc file này. `${PGPASS}` được thay vào chuỗi kết nối. `Host=postgres` là tên service trong `compose.yaml`, không phải `localhost`.
- `Jwt__SigningKey` dùng để ký JWT và bảo vệ mã OTP. Thời hạn mặc định trong `appsettings.json` là 15 phút cho access token và 30 ngày cho phiên có thể làm mới. Mỗi lần gọi `POST /api/v1/auth/refresh` thành công, hãy thay cả hai token bằng cặp mới. Hạn cuối của phiên giữ nguyên.
- Khi phát triển bằng Docker, giữ `Smtp__Host=mailpit`, `Smtp__Port=1025`, `Smtp__EnableSsl=false` và địa chỉ gửi trong `.env.example`. Khi gửi thư thật, cấu hình `Smtp__Host`, `Smtp__Port` (thường là 587), `Smtp__EnableSsl=true` để dùng STARTTLS, `Smtp__From` và cặp `Smtp__Username`, `Smtp__Password` nếu nhà cung cấp yêu cầu.
- Để bật đăng nhập Google trên Android, điền cùng OAuth client ID loại Web vào `Google__WebClientId` của backend và `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` của mobile. Phần này cần bản dựng Android có thư viện Google gốc. Các luồng email chạy độc lập với cấu hình Google.

Lưu ý:

- Mật khẩu chỉ nên gồm chữ và số. Các ký tự `$`, `;`, `"` sẽ làm hỏng chuỗi kết nối.
- `.env` và `.pgpass` là bí mật của riêng máy bạn, **không commit**. Chạy `git status` mà thấy hai file này là phải dừng lại kiểm tra `.gitignore`.
- Không ghi mật khẩu thật vào `appsettings.json`, vì file đó được commit.

## 5. Cách A: chạy cả backend bằng Docker

Dành cho người làm mobile hoặc ai chỉ cần có API để gọi. Không cần cài .NET SDK.

```bash
cd backend/Api
docker compose -p campusmate-dev --profile dev-mail up -d --build
docker compose -p campusmate-dev --profile dev-mail ps
```

Chờ đến khi cả `postgres` và `backend` đều báo `healthy`, rồi kiểm tra:

```bash
curl http://localhost:8080/health
```

Kết quả đúng là `Healthy`. Trên máy tính, mở [Mailpit](http://localhost:8025) để đọc mã OTP 6 chữ số sau khi đăng ký hoặc chọn quên mật khẩu. Thư thử nghiệm chỉ xuất hiện trong Mailpit.

Tên dự án Compose `campusmate-dev` xác định container và volume PostgreSQL. Khi dùng lại dữ liệu sẵn có, thay `campusmate-dev` bằng đúng tên dự án Compose đã tạo volume đó trong mọi lệnh.

- Lần đầu build sẽ lâu vì phải tải image .NET và Postgres.
- `.env` đặt `ASPNETCORE_ENVIRONMENT=Development`, nên container tự migrate và có `http://localhost:8080/openapi/v1.json`.
- Sau mỗi lần `git pull` có code backend mới, chạy lại `docker compose -p campusmate-dev --profile dev-mail up -d --build`.
- Xem log bằng `docker compose -p campusmate-dev logs -f backend`.
- Dừng và giữ dữ liệu bằng `docker compose -p campusmate-dev --profile dev-mail down`.

## 6. Cách B: chạy API bằng dotnet, PostgreSQL và Mailpit trong Docker

Dành cho người viết backend, để chạy nhanh và debug trong Rider hoặc VS Code.

**Bước 1.** Khởi động hai dịch vụ phụ trợ. Khi chạy trực tiếp trên máy ở Development, API mặc định gửi thư tới Mailpit qua `127.0.0.1:1025`.

```bash
cd backend/Api
docker compose -p campusmate-dev --profile dev-mail up -d postgres mailpit
```

**Bước 2.** Đặt chuỗi kết nối và khóa JWT trong cùng terminal chạy API. `appsettings.json` chỉ có mật khẩu giả và chưa ghi `Database=`, nên hãy ghi đè bằng biến môi trường, đừng sửa file. `dotnet run` không tự lấy biến từ file `.env` của Docker.

Linux, macOS (bash, zsh):

```bash
export ConnectionStrings__Postgres="Host=127.0.0.1;Port=5432;Database=campus_mate;Username=campus_mate_user;Password=<mật khẩu trong .pgpass>"
export Jwt__SigningKey="<khóa ngẫu nhiên ít nhất 32 ký tự của máy bạn>"
dotnet run --launch-profile http
```

Windows PowerShell:

```powershell
$env:ConnectionStrings__Postgres="Host=127.0.0.1;Port=5432;Database=campus_mate;Username=campus_mate_user;Password=<mật khẩu trong .pgpass>"
$env:Jwt__SigningKey="<khóa ngẫu nhiên ít nhất 32 ký tự của máy bạn>"
dotnet run --launch-profile http
```

Biến này chỉ có hiệu lực trong terminal vừa đặt. Mở terminal mới thì phải đặt lại.

Trong Rider: **Run → Edit Configurations → Environment variables**, thêm `ConnectionStrings__Postgres` và `Jwt__SigningKey` với giá trị của máy bạn.

**Bước 3.** Kiểm tra:

```bash
curl http://localhost:5146/health
```

Ghi chú:

- Nên dùng profile `http`. Profile `https` (`https://localhost:7124`) cần chứng chỉ dev: `dotnet dev-certs https --trust`.
- Khi chạy profile `http`, log có cảnh báo `Failed to determine the https port for redirect`. Cảnh báo này vô hại.

**Tóm tắt địa chỉ**

| Thành phần | Địa chỉ |
|---|---|
| API chạy bằng Docker | `http://localhost:8080` |
| API chạy bằng `dotnet run`, profile `http` | `http://localhost:5146` |
| API chạy bằng `dotnet run`, profile `https` | `https://localhost:7124` |
| PostgreSQL | `127.0.0.1:5432`, database `campus_mate`, user `campus_mate_user` |

## 7. Gọi API từ app mobile

| App chạy trên | Backend chạy bằng Docker | Backend chạy bằng `dotnet run` |
|---|---|---|
| Máy ảo Android | `http://10.0.2.2:8080` | `http://10.0.2.2:5146` |
| Điện thoại thật, cùng Wi-Fi | `http://<IP LAN của máy chạy backend>:8080` | Chạy `dotnet run --launch-profile http --urls http://0.0.0.0:5146`, rồi dùng `http://<IP LAN>:5146` |

- Trên máy ảo Android, `localhost` là chính máy ảo, không phải máy tính của bạn. Phải dùng `10.0.2.2`.
- Xem IP LAN bằng `ip addr` (Linux) hoặc `ipconfig` (Windows). Nếu điện thoại vẫn không gọi được, kiểm tra tường lửa có chặn cổng không.
- HTTP chỉ dùng khi phát triển. APK bản release chặn HTTP, nên phải trỏ tới server HTTPS đã deploy.
- `EXPO_PUBLIC_API_URL` phía mobile là địa chỉ gốc trong bảng, bỏ phần `/api/v1`. Đăng ký trả `201` kèm email chờ xác thực. Xác thực OTP thành công mới cấp phiên đăng nhập. Mã có hiệu lực 10 phút, dùng một lần. Mỗi lần gửi lại cách lần trước ít nhất 60 giây.
- Backend chưa cấu hình CORS, nên trình duyệt web khác origin có thể bị chặn. Xem [hướng dẫn frontend](../docs/FRONTEND_GUIDE.md) để phân biệt xem UI demo và gọi API thật.

### Thử tải lên, tải xuống và xóa tài liệu (`Materials`)

Các endpoint ghi chú có sẵn trong [CampusMate.Api.http](Api/CampusMate.Api.http). Với upload tài liệu dạng `multipart/form-data` (tối đa 10 MB, trường tệp tên `file`), dùng `curl`:

```bash
# Tải lên tệp PDF (kỳ vọng 201 kèm header Location; vượt quá 10 MB trả 413 với code = file_too_large)
curl -i -X POST "http://localhost:8080/api/v1/subjects/<subjectId>/documents" \
  -H "Authorization: Bearer <accessToken>" \
  -F "file=@./tailieu.pdf;type=application/pdf"

# Tải xuống tệp (tài khoản khác gọi nhận 404)
curl --fail --show-error -o downloaded.pdf "http://localhost:8080/api/v1/documents/<documentId>/download" \
  -H "Authorization: Bearer <accessToken>"

# Xóa tài liệu (kỳ vọng 204)
curl -i -X DELETE "http://localhost:8080/api/v1/documents/<documentId>" \
  -H "Authorization: Bearer <accessToken>"
```

Trên Windows PowerShell, dùng `curl.exe` và viết từng lệnh trên một dòng, bỏ dấu `\` ở cuối các dòng Bash. Khi tải xuống, tránh dùng `-i` vì tùy chọn này ghi cả header HTTP vào tệp PDF.

## 8. Migration

- Ở Development, API tự áp migration mỗi lần khởi động. Thành viên khác chỉ cần pull code về và chạy, không phải gõ lệnh migration.
- Khi nâng cấp từ 9 bảng, giữ dữ liệu hiện có và áp dụng migration `20261212084932_IdentitySessionsAndEmailVerification`. Trong Production, áp dụng migration này trước khi chạy bản API mới. JWT cũ thiếu mã phiên và sẽ bị từ chối. Tài khoản email cũ cần đăng nhập lại, yêu cầu gửi mã xác thực, rồi nhập mã từ hộp thư để nhận phiên mới.
- **Mỗi lúc chỉ một người tạo migration** (quy tắc R-23), tránh hai migration xung đột nhau.

Người phụ trách migration làm như sau (dừng API trước):

```bash
cd backend/Api
dotnet ef migrations add <TenMigration> --output-dir Persistence/Migrations
```

- Đặt tên theo nội dung thay đổi, ví dụ `AddTaskIndexes`.
- Đọc lại file sinh ra trước khi commit, và commit cả `AppDbContextModelSnapshot.cs`.
- Lỡ tạo sai mà chưa push thì gỡ bằng `dotnet ef migrations remove`.
- Các lệnh `dotnet ef` đọc chuỗi kết nối giống `dotnet run`, nên hãy đặt biến `ConnectionStrings__Postgres` như mục 6 trước khi chạy.

## 9. Xem dữ liệu trong database

```bash
cd backend/Api
docker compose -p campusmate-dev exec postgres psql -U campus_mate_user -d campus_mate
```

Trong `psql`:

- `\dt` liệt kê các bảng.
- Tên bảng có chữ hoa nên phải đặt trong ngoặc kép, ví dụ `SELECT * FROM "TaskItem";`. Viết `SELECT * FROM TaskItem;` sẽ báo lỗi không tìm thấy bảng.
- `\q` để thoát.

Nếu dùng DBeaver hoặc tab Database của Rider: host `127.0.0.1`, port `5432`, database `campus_mate`, user `campus_mate_user`, mật khẩu trong `.pgpass`.

## 10. Khi thêm một module

1. Viết mã trong `Api/Modules/<TênModule>/`.
2. Đăng ký service: thêm `services.AddXxxModule();` vào `AddCampusMateServices` trong `Api/DependencyInjection.cs`.
3. Gắn endpoint trong chuỗi `MapEndpoints` ở `Api/Endpoints.cs`. `Program.cs` đã gọi `app.MapEndpoints()`. Endpoint nghiệp vụ yêu cầu access token hợp lệ.
4. Entity mới cần một lớp `IEntityTypeConfiguration<T>`. `AppDbContext` tự nhận lớp này qua `ApplyConfigurationsFromAssembly`. Sau đó báo người phụ trách migration.

Quy tắc viết mã đầy đủ có trong repository: [quy tắc triển khai](../docs/rules/implementation_rules.md) và [đặc tả](../docs/rules/spec_requirements.md), ưu tiên phạm vi §9.1.

## 11. Lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `Bind for 0.0.0.0:5432 failed: port is already allocated` (hoặc cổng `8080`) | PostgreSQL cài sẵn trên máy, hoặc một container khác, đang chiếm cổng | Linux: `sudo systemctl stop postgresql`. Windows: dừng service PostgreSQL trong Services. |
| Log báo `password authentication failed for user "campus_mate_user"` | `PGPASS` trong `.env` khác nội dung `.pgpass`, hoặc bạn đã đổi `.pgpass` sau lần chạy đầu. Postgres chỉ đọc mật khẩu khi tạo volume lần đầu. | Đặt lại mật khẩu cũ, hoặc `docker compose down -v` rồi chạy lại (mất dữ liệu). |
| `/health` trả `Unhealthy` khi chạy `dotnet run` | Chưa đặt biến `ConnectionStrings__Postgres`, nên API dùng mật khẩu giả trong `appsettings.json` | Làm lại bước 2 ở mục 6, trong cùng terminal với `dotnet run`. |
| Khởi động báo `Missing Postgres connection configuration.` | Không tìm thấy `ConnectionStrings:Postgres` ở đâu cả | Kiểm tra `.env` (khi chạy Docker) hoặc biến môi trường (khi chạy `dotnet run`). |
| Container `postgres` tắt ngay, log nhắc tới `/var/lib/postgresql/18/docker` | Volume cũ do Postgres 18 tạo, còn image hiện tại là Postgres 19 | `docker compose down -v` rồi chạy lại (mất dữ liệu cũ). |
| `Unable to configure HTTPS endpoint` khi chạy profile `https` | Máy chưa có chứng chỉ dev | Dùng `--launch-profile http`, hoặc chạy `dotnet dev-certs https --trust`. |
| `503 email_unavailable` | API chưa gửi được thư OTP | Kiểm tra profile `dev-mail`, cổng 1025 và tên máy SMTP. Dùng `mailpit` trong Compose và `127.0.0.1` khi chạy bằng dotnet trên máy. |
| `403 email_not_verified` | Tài khoản đang chờ xác thực | Dùng `POST /api/v1/auth/resend-verification`, lấy mã mới nhất và gọi `POST /api/v1/auth/verify-email`. |
| Khởi động lỗi `Jwt:SigningKey` | Thiếu khóa hoặc khóa dưới 32 ký tự | Đặt `Jwt__SigningKey` hợp lệ trong `.env` Docker hoặc biến môi trường của tiến trình `dotnet run`. |
| App trên máy ảo Android báo `Network request failed` | App gọi `localhost` thay vì `10.0.2.2` | Xem mục 7. |
