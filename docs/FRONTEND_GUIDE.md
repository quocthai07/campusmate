# CampusMate — Hướng dẫn phát triển mobile

Tài liệu này dành cho thành viên nhóm và AI làm giao diện trong `mobile/`. Ứng dụng dùng React Native, Expo SDK 58, TypeScript và Expo Router; Android là nền tảng nghiệm thu. Đọc [AGENTS.md ở gốc repository](../AGENTS.md) và [mobile/AGENTS.md](../mobile/AGENTS.md) trước khi sửa mã.

## 1. Đọc quy tắc và biết phần nào đã nối API

- [Đặc tả yêu cầu](./rules/spec_requirements.md): **§9.1** quyết định phạm vi bản nộp, ưu tiên hơn mô tả sản phẩm đầy đủ ở §3–8.
- [Quy tắc triển khai](./rules/implementation_rules.md): đối chiếu mã R khi viết và review, đặc biệt R-36–R-41.
- `docs/rules/` là bản sao nguyên văn từ hai file tương ứng trong `QuyTac/` của workspace để người clone repository cũng có tài liệu. Khi cập nhật nguồn, đồng bộ cả bản sao; không sửa riêng một bản rồi để nội dung khác nhau.

| Phần | Trạng thái nối backend |
| --- | --- |
| Identity | Có đăng ký, đăng nhập email và đọc hồ sơ `/me`. Mobile dùng tài khoản thật, không cần phiên Development cố định. |
| Subjects | Có môn học, lịch lặp và buổi học theo khoảng ngày. Giữ các chức năng đã có của module, gồm nhập theo tiết, lưới tuần và cách trình bày tham chiếu VLE. |
| Focus | Có cài đặt tập trung, ghi nhận phiên, tổng điểm và mốc quà. Chỉ cập nhật điểm/quà sau phản hồi máy chủ. |
| Tasks | Chưa có endpoint nghiệp vụ trong backend hiện tại. Giao diện mẫu/demo là chỉ đọc và phải được ghi nhãn; biểu mẫu không báo đã lưu giả. |
| Materials | Chưa có endpoint ghi chú/tài liệu. Không báo tải lên hoặc lưu ghi chú thành công. Giới hạn 10 MB là yêu cầu để tích hợp sau. |
| Reminders | Chưa có hợp đồng/API danh sách nhắc. Chưa thể nghiệm thu đồng bộ và đặt nhắc đúng theo dữ liệu máy chủ. Việc cài `expo-notifications` không đồng nghĩa luồng này đã hoạt động. |

Các endpoint thực tế được gắn tại `backend/Api/Endpoints.cs`. Mọi thay đổi trạng thái tích hợp cần cập nhật bảng này và README; không coi một entity/database table là endpoint đã có.

Bản nộp không có học kỳ, việc con, tìm kiếm, Google login, Google Calendar, widget, làm mới token, xóa mềm, kiểm tra phiên bản bản ghi hoặc sửa khi mất mạng (§9.1 và implementation_rules §11). R-46 quy định mốc hạn chế gộp; yêu cầu mới về giao diện đã được người dùng cho phép vẫn được triển khai trong phạm vi yêu cầu đó, không tự mở thêm nghiệp vụ hoặc bỏ qua review.

## 2. Chạy sau khi clone

### Backend trước

Làm theo [backend/README.md](../backend/README.md) để cấu hình PostgreSQL và JWT, rồi khởi động API. Cần chuỗi kết nối hợp lệ có database, user, mật khẩu; `Jwt__SigningKey` là khóa bí mật ngẫu nhiên tối thiểu 32 ký tự. Không đưa khóa, mật khẩu hoặc token vào mobile hay Git. Nếu thiếu DB/JWT, luồng đăng nhập thật không chạy được.

Kiểm tra `/health` của API. Khi chạy Development có `/openapi/v1.json`. Địa chỉ HTTP chỉ phục vụ phát triển; bản production dùng HTTPS theo R-50.

### Mobile trên Android

Trong terminal tại `mobile/`:

```powershell
npm ci
$env:EXPO_PUBLIC_API_URL = 'http://10.0.2.2:5146'
npm run android
```

Mở máy ảo từ Android Studio → Device Manager trước khi chạy. Ví dụ trên dùng API `dotnet run` profile `http`; nếu dùng Docker, đổi cổng thành `8080`.

| Thiết bị | API local |
| --- | --- |
| Android Emulator chuẩn | `http://10.0.2.2:5146` hoặc cổng `8080` khi dùng Docker |
| Điện thoại cùng Wi-Fi | `http://<IP-LAN-máy-chạy-API>:5146`; API phải lắng nghe trên địa chỉ LAN và tường lửa cho phép kết nối |
| Android qua ADB reverse | Chạy `adb reverse tcp:5146 tcp:5146`, rồi dùng `http://127.0.0.1:5146` |
| Production | URL máy chủ HTTPS đã triển khai |

`EXPO_PUBLIC_API_URL` là **địa chỉ gốc, không thêm `/api/v1`**. Ví dụ đúng: `http://10.0.2.2:5146`. Các hàm trong `src/api` tự dùng đường dẫn API. Biến `EXPO_PUBLIC_*` được đưa vào bundle nên chỉ chứa cấu hình công khai, không chứa bí mật.

Biến PowerShell chỉ có hiệu lực trong terminal hiện tại. Sau khi đổi biến cấu hình, khởi động lại Expo. Đăng ký bằng họ tên/email/mật khẩu rồi đăng nhập để thử API thực.

### Xem demo giao diện

```powershell
$env:EXPO_PUBLIC_DEMO_MODE = '1'
npm run android
```

Cờ này cho phép mở chế độ demo trong build; bản Development cũng có lối vào demo trên giao diện. Demo phải hiển thị nhãn dữ liệu mẫu và chỉ đọc. Đây là cách xem UI khi chưa có máy chủ, không phải đăng nhập thật hoặc bằng chứng dữ liệu đã lưu. Tắt cờ/khởi động lại Expo khi thử nghiệm luồng API bình thường. Không dùng `EXPO_PUBLIC_SUBJECTS_PREVIEW` hoặc phiên phát triển cố định làm điều kiện chạy mặc định.

### Bản web

`npm run web` hữu ích để xem bố cục. Backend hiện chưa cấu hình CORS, nên trình duyệt gọi API khác origin có thể bị chặn dù Android gọi được. Chỉ coi API web là đã hoạt động khi nhóm cấu hình và kiểm tra CORS/reverse proxy phù hợp. Không tắt bảo mật trình duyệt để coi là đã sửa lỗi.

## 3. Bản đồ thư mục

```text
mobile/src/
├── app/
│   ├── _layout.tsx             # Root Stack và provider dùng chung
│   ├── (tabs)/                 # Năm tab chính
│   │   ├── index.tsx           # Hôm nay
│   │   ├── timetable.tsx       # Lịch
│   │   ├── tasks.tsx           # Công việc
│   │   ├── subjects.tsx        # Môn học
│   │   └── focus.tsx           # Tập trung
│   ├── sign-in.tsx
│   ├── register.tsx
│   ├── tasks/new.tsx
│   ├── settings.tsx
│   └── rewards.tsx
├── api/                        # Client HTTP và hợp đồng theo module
├── features/
│   ├── auth/                   # Identity ở phía mobile
│   ├── subjects/
│   ├── tasks/
│   ├── reminders/
│   ├── materials/
│   └── focus/
├── components/ui/
│   ├── app-ui.tsx              # Thành phần giao diện dùng chung
│   └── app-icon.tsx            # Icon dùng chung
├── constants/theme.ts          # Semantic theme và các giá trị dùng chung
├── hooks/use-theme.ts          # Theme đang dùng
└── theme/tokens.json           # Nguồn token Blue Study duy nhất
```

Route `subjects/[id]` có thể dùng cho màn hình chi tiết môn/demo khi hiện diện trong nhánh. File route chỉ nối điều hướng với màn hình; không đặt API client, nghiệp vụ hoặc dữ liệu mẫu trong `app/`. Không tạo navigator riêng cạnh Expo Router. Các helper nhập ngày/tiết học và test của Subjects vẫn ở module Subjects.

### Theme và thiết kế dùng chung

[mobile/src/theme/tokens.json](../mobile/src/theme/tokens.json) là **nguồn token duy nhất** cho cả ứng dụng và bộ thiết kế. `src/constants/theme.ts` đọc trực tiếp file này; màn hình dùng `useTheme` và component chung để áp dụng màu semantic, typography, khoảng cách và kích thước. Khi đổi theme, sửa token nguồn thay vì thêm bảng màu trong từng màn hình.

Các script trong `docs/design/scripts/` cũng đọc trực tiếp token nguồn để tạo lại SVG và kiểm tra màu; không có bản token sao chép hoặc bước đồng bộ. Xem [bộ thiết kế và cách tạo SVG](design/README.md) để làm việc với Figma, và [quy tắc thiết kế](design/DESIGN_RULES.md) để tra màu, bố cục, vùng chạm và trạng thái UI.

## 4. Thêm hoặc sửa một chức năng

1. Xác định yêu cầu, phần phạm vi §9.1 và module sở hữu. Đọc route, màn hình, API và test liên quan trước khi sửa.
2. Kiểm tra endpoint/backend contract thật. Nếu chưa có contract, làm UI chỉ đọc hoặc trạng thái “Chưa kết nối”, ghi rõ trong tài liệu; không giả response thành công.
3. Thêm hàm gọi HTTP và kiểu request/response trong `src/api`, rồi để feature sử dụng. Không gọi `fetch` trực tiếp trong màn hình (R-36). Dùng cùng client để xử lý URL, token và lỗi.
4. Tái sử dụng `app-ui.tsx`, `app-icon.tsx`, `useTheme` và semantic token. Không viết mã hex mới trong màn hình; màu môn là dữ liệu nhận diện và là ngoại lệ. Không đổi màu chủ đạo bằng cách sửa từng component.
5. Làm đủ tải/có dữ liệu/trống/lỗi kèm Thử lại (R-38), rồi kiểm tra offline chỉ đọc (R-39).
6. Chỉ cập nhật UI “Đã lưu”, tiến độ, trạng thái, tổng điểm hoặc quà sau response máy chủ; giữ form khi lỗi (DB-01, R-37, R-39).
7. Chạy kiểm tra liên quan, rà lại phạm vi file, cập nhật tài liệu khi contract hoặc cách chạy thay đổi, rồi gửi pull request.

Khi giao việc cho AI, nêu rõ màn hình/module, mã R/QT liên quan, hành vi cần đổi, trạng thái API, các file được sửa và điều kiện kiểm tra. Yêu cầu AI báo riêng kết quả đã chạy với phần còn chưa xác minh; không suy từ screenshot ra API hoạt động. AI cần đọc `AGENTS.md`, hai file trong `docs/rules/`, và mã hiện có, giữ chức năng Subjects đang dùng thay vì thay bằng mock.

## 5. Quy ước hành vi bắt buộc

### Kết nối, lưu và dữ liệu đệm

- Mỗi danh sách có bốn trạng thái R-38; offline là trạng thái kết nối bổ sung, không biến cache thành danh sách trống.
- Offline hiển thị dữ liệu đã tải cùng thời điểm cập nhật khi có; khóa thêm, sửa, xóa. Giữ thời điểm lần tải thật, không đóng dấu thời gian mới chỉ vì đọc lại cache. Lưu lỗi giữ nội dung và cho Thử lại (DB-04, DB-06, R-39).
- Native cất token trong SecureStore; cache dùng SQLite key-value. Web giữ token trong bộ nhớ, không persist vào localStorage; tải lại trang cần đăng nhập lại. Cache không phải nguồn dữ liệu gốc (R-41, spec §1.3).
- Đăng xuất xóa token và dữ liệu đệm của tài khoản. Khi luồng nhắc được tích hợp, phải hủy nhắc đã đặt theo R-41; hiện tại chưa có danh sách nhắc từ server để xác minh luồng đồng bộ này.
- Sau thay đổi công việc/lịch học phải tải lại nhắc; tải thành công rồi mới thay nhắc cũ (R-40). Đây là điều kiện tích hợp Reminders, chưa được coi là hoàn tất khi contract chưa có.

### Đăng nhập

Đăng ký gửi `{ fullName, email, password }`; đăng nhập gửi `{ email, password }`. Backend trả `{ accessToken, tokenType, expiresAt, user }`, trong đó user có `id`, `email`, `fullName`, `timeZoneId`. Dùng `/api/v1/me` để lấy hồ sơ. Lỗi đăng nhập hiển thị chung, không tiết lộ email tồn tại hay mật khẩu sai (R-31). Không tự làm refresh token trong phạm vi này.

### Công việc và ngày giờ

Ngày dự định và hạn chót là hai trường độc lập. Ngày dự định chỉ có ngày; hạn chót có ngày và giờ tùy chọn. Không có giờ thì hạn là 23:59; có giờ mà thiếu ngày là lỗi (R-25, QT-28). Chọn 100% không tự đánh dấu hoàn thành (QT-09). Không tính lại tiến độ hoặc trạng thái trong mobile (R-37); Tasks hiện chưa có endpoint nên không thực hiện các phép tính giả để minh họa đã lưu.

### Focus và mốc quà

- Mặc định 25 phút và 5 điểm; thời lượng 5–120 phút, điểm mỗi phiên 1–100 (QT-36).
- Tạo UUID ngẫu nhiên cho một phiên và giữ nguyên UUID đó khi gửi lại phiên đang chờ; không tạo UUID mới mỗi lần nhấn Thử lại (R-18, QT-39).
- Khi bắt đầu, giữ thời lượng và mức điểm của phiên. Chỉ phiên chạy hết thời lượng mới được gửi để ghi nhận; bỏ phiên không có điểm (QT-37, QT-38).
- Khi gửi lỗi, giữ phiên chờ và tổng điểm cũ. Chỉ phản ánh điểm/quà từ response máy chủ; không cộng điểm cục bộ theo đồng hồ (R-37).
- Tự thưởng không trừ điểm; mỗi mốc chỉ xác nhận một lần. Không cộng điểm từ hoàn thành công việc trong bản nộp (QT-40, QT-41, §9.1).

## 6. Kiểm tra và gửi pull request

Chạy trong `mobile/`:

```powershell
npm run typecheck
npm run lint
npm test
```

`npm test` kiểm tra logic frontend, không gọi backend/database thật. Khi thay hành vi, chạy/thêm test phù hợp với lỗi hoặc quy tắc nghiệp vụ cần bảo vệ; không tạo test chỉ để lặp lại markup. Kết quả kiểm tra, ảnh chạy thực tế và phần chưa nghiệm thu được ghi tại [VERIFICATION.md](VERIFICATION.md); cập nhật bản ghi đó khi chạy vòng kiểm tra mới.

Kiểm tra thủ công cần làm khi có backend hợp lệ: đăng ký/đăng nhập, môn và lịch cũ vẫn sửa được, Focus gửi lại cùng phiên không cộng hai lần, lỗi API giữ form, bốn trạng thái danh sách, offline chỉ đọc, light/dark và màn hình nhỏ. APK/điện thoại thật, nhắc đúng giờ và hai tài khoản phải được kiểm tra riêng; việc typecheck/lint hoặc xem web không chứng minh các phần đó đã đạt.

Theo R-42–R-45: tạo nhánh `module/viec`, không đẩy thẳng vào `main`; mỗi PR giải quyết một việc, lấy `main` mới trước khi mở PR, có người khác review rồi mới gộp. Mô tả PR nêu thay đổi nhìn thấy được, API liên quan, kiểm tra đã chạy và giới hạn còn lại. Khi chạm quy tắc chung/contract, báo người đang dùng nó.
