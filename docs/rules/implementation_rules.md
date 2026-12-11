# Quy tắc triển khai

Bộ quy tắc này áp dụng cho mọi mã của bản nộp 12/12/2026. Mỗi quy tắc có mã để nhắc nhau khi review, ví dụ "vi phạm R-03". Muốn làm khác thì báo nhóm trước khi viết.

## 1. Module và chiều phụ thuộc

| Mã | Quy tắc |
| --- | --- |
| R-01 | Backend chỉ có `CampusMate.Api` và `CampusMate.Tests`. Mã nghiệp vụ nằm trong sáu thư mục: Identity, Subjects, Tasks, Reminders, Materials, Focus. |
| R-02 | Lời gọi đi một chiều: Endpoint → Service → Entity. Entity không biết HTTP, EF Core hay service. |
| R-03 | Module khác chỉ được gọi qua `ISubjectReader` và `ITaskReader`. Không inject service và không truy vấn `DbSet` của module khác. |
| R-04 | Chiều phụ thuộc cố định: Tasks và Materials gọi Subjects; Reminders gọi Tasks và Subjects. Không thêm chiều ngược lại. |
| R-05 | Chỉ tạo interface khi module khác cần gọi, hoặc để tách khỏi hạ tầng như `ICurrentUser`, `IFileStorage`. |
| R-06 | Không thêm repository, mediator, outbox hay thư viện mapping trong bản nộp. |
| R-07 | `Program.cs` khai báo sẵn cả sáu module. Mỗi người chỉ sửa thư mục của mình; sửa `Common`, `Persistence` hoặc `Program.cs` thì báo nhóm. |

## 2. Nghiệp vụ

Chọn chỗ đặt một kiểm tra theo bảng này:

| Kiểm tra cần gì | Đặt ở | Ví dụ |
| --- | --- | --- |
| Chỉ cần định dạng đầu vào | Contracts | Tiêu đề trống hoặc quá dài |
| Chỉ cần dữ liệu của chính đối tượng | Entity | Hạn chót có giờ mà thiếu ngày |
| Cần database hoặc module khác | Service | Môn học có tồn tại không |
| Phải đúng khi hai request chạy cùng lúc | Ràng buộc database | Email không trùng |

| Mã | Quy tắc |
| --- | --- |
| R-08 | Setter của entity là `private`. Tạo bằng hàm tĩnh như `Create`, đổi trạng thái bằng phương thức như `Complete`. |
| R-09 | Không lưu giá trị suy ra được: trạng thái công việc, quá hạn, tổng điểm, mốc quà đã mở, buổi học. |
| R-10 | Lỗi nghiệp vụ ném `DomainException` hoặc `NotFoundException`. Endpoint không dùng `try/catch`; phần xử lý lỗi chung đổi sang mã HTTP. |
| R-11 | Lấy giờ hiện tại qua `TimeProvider`, không gọi `DateTime.Now` hay `DateTimeOffset.UtcNow`, để viết test được. |
| R-12 | Hàm bất đồng bộ có hậu tố `Async`, nhận `CancellationToken` và chuyển tiếp xuống EF Core. |

## 3. API

| Mã | Quy tắc |
| --- | --- |
| R-13 | Dùng Minimal API, gom bằng `MapGroup` với tiền tố `/api/v1`. Mọi nhóm yêu cầu đăng nhập, trừ `/auth/register` và `/auth/login`. |
| R-14 | Request và response là `sealed record` có hậu tố `Request`, `Response`. Không trả entity ra ngoài. |
| R-15 | JSON dùng camelCase, enum là chuỗi, ngày `yyyy-MM-dd`, giờ `HH:mm:ss`, thời điểm theo ISO 8601 có múi giờ. |
| R-16 | Mọi lỗi trả về theo `ProblemDetails`. |
| R-17 | Dùng OpenAPI có sẵn của .NET 10, không cài Swashbuckle. Đổi API đã thống nhất thì báo người đang dùng nó. |
| R-18 | Ứng dụng sinh mã cho phiên Pomodoro. Gửi lại cùng mã thì trả kết quả cũ, không cộng điểm lần nữa. |

| Trường hợp | Mã HTTP |
| --- | --- |
| Tạo mới | 201, kèm header `Location` |
| Đọc, sửa, hoàn thành, mở lại, tự thưởng | 200 |
| Xóa | 204 |
| Dữ liệu sai hoặc vi phạm quy tắc của entity | 400 |
| Chưa đăng nhập hoặc token hết hạn | 401 |
| Không tồn tại, hoặc là dữ liệu của người khác | 404 |
| Email đã có tài khoản | 409 |
| Tệp quá 10 MB | 413 |

## 4. Database và migration

| Mã | Quy tắc |
| --- | --- |
| R-19 | Một `AppDbContext`. Cấu hình bảng bằng Fluent API trong file `...Configuration.cs` của từng module. |
| R-20 | Mọi entity trừ `User` có `UserId` và được lọc bằng query filter trong `AppDbContext`. Không dùng `IgnoreQueryFilters`. |
| R-21 | Xóa môn học thì lịch học, bài tập, ghi chú và tài liệu bị xóa theo bằng khóa ngoại. |
| R-22 | Truy vấn chỉ đọc dùng `AsNoTracking` hoặc `Select` thẳng sang response. |
| R-23 | Thai Dong tạo migration đầu tiên cho cả 9 bảng. Sau đó mỗi lúc chỉ một người tạo migration, sau khi đã lấy `main` mới nhất. |
| R-24 | Không sửa migration đã có trên `main`. Sai thì tạo migration mới để sửa. |

## 5. Ngày, giờ và nhắc nhở

| Mã | Quy tắc |
| --- | --- |
| R-25 | `PlannedDate` và `DueDate` là `DateOnly`, `DueTime` là `TimeOnly`. Hạn chót không có giờ được tính là 23:59. |
| R-26 | Đổi ngày giờ theo múi giờ của tài khoản, mặc định `Asia/Ho_Chi_Minh`. Không dựa vào múi giờ của máy chủ. |
| R-27 | Mọi `DateTimeOffset` phải đổi sang UTC trước khi lưu, kể cả giá trị do ứng dụng gửi lên. Npgsql từ chối giá trị có độ lệch khác 0 với cột `timestamptz`. |
| R-28 | Máy chủ tính danh sách nhắc cho 14 ngày: trước hạn chót 1 ngày và 2 giờ, trước giờ học 30 phút. Bỏ mốc đã qua và việc đã hoàn thành. |
| R-29 | Mã nhắc cố định, dạng `task:{taskId}:{số phút}` hoặc `class:{scheduleId}:{ngày}:{số phút}`, để tải lại không báo hai lần. |

## 6. Bảo mật

| Mã | Quy tắc |
| --- | --- |
| R-30 | `UserId` chỉ lấy từ token qua `ICurrentUser`, không nhận từ body, query hay đường dẫn. |
| R-31 | Băm mật khẩu bằng `PasswordHasher` của ASP.NET Core. Đăng nhập sai thì báo chung một câu, không nói email hay mật khẩu sai. |
| R-32 | Khóa ký token và chuỗi kết nối nằm trong biến môi trường, không đưa lên kho mã. |
| R-33 | UserId cố định chỉ chạy ở môi trường Development, và phải gỡ trước 22:00 thứ Tư 09/12. |
| R-34 | Tên tệp trên đĩa do máy chủ sinh, không dùng tên tệp người dùng gửi. Tải tệp về phải qua API có kiểm tra chủ sở hữu. |
| R-35 | Không ghi mật khẩu, token hay nội dung ghi chú vào nhật ký. |

## 7. Ứng dụng React Native

| Mã | Quy tắc |
| --- | --- |
| R-36 | Thư mục `features/` chia theo đúng sáu module. Mọi lời gọi máy chủ đi qua `src/api`, không gọi `fetch` trong màn hình. |
| R-37 | Không tính lại tiến độ, điểm hay trạng thái trong ứng dụng. Dùng giá trị máy chủ trả về. |
| R-38 | Màn hình danh sách có đủ bốn trạng thái: đang tải, có dữ liệu, trống, lỗi kèm nút Thử lại. |
| R-39 | Mất mạng thì hiện dữ liệu đã tải và khóa nút thêm, sửa, xóa. Lưu thất bại thì giữ nguyên nội dung đang nhập. |
| R-40 | Sau mỗi thay đổi công việc hoặc lịch học, và mỗi lần mở ứng dụng, tải lại danh sách nhắc. Tải thành công rồi mới hủy nhắc cũ và đặt nhắc mới. |
| R-41 | Token lưu trong vùng bảo mật của điện thoại. Đăng xuất thì xóa token, dữ liệu đệm và mọi nhắc đã đặt. |

## 8. Git và gộp mã

| Mã | Quy tắc |
| --- | --- |
| R-42 | `main` luôn build và chạy được. Không đẩy thẳng lên `main`. |
| R-43 | Nhánh đặt tên `module/viec`, ví dụ `tasks/create-api`. Mỗi pull request chỉ làm một việc. |
| R-44 | Gộp mã ít nhất một lần mỗi ngày, trước mốc 22:00. Lấy `main` mới nhất trước khi mở pull request. |
| R-45 | Một người khác xem rồi mới gộp. Người xem kiểm tra trước hết R-03, R-20 và R-30. |
| R-46 | Từ 12:00 thứ Sáu 11/12 chỉ gộp bản sửa lỗi. |

## 9. Đưa lên máy chủ

| Mã | Quy tắc |
| --- | --- |
| R-47 | API và PostgreSQL chạy bằng `compose.yaml`. Dữ liệu và tệp tải lên nằm trong volume, không mất khi chạy lại container. |
| R-48 | Chỉ triển khai từ `main`, do Thai Dong làm. Không sửa mã hay database trực tiếp trên máy chủ. |
| R-50 | Ứng dụng gọi máy chủ qua HTTPS. Địa chỉ máy chủ nằm trong cấu hình, không viết cứng trong màn hình. |
| R-51 | Sau mỗi lần triển khai, thử ba việc trên điện thoại thật: đăng nhập, thêm một công việc, tải danh sách nhắc. |

## 10. Khi nào một việc được coi là xong

- Build không lỗi, test qua, và đã gộp vào `main`.
- Chạy được trên điện thoại thật, nối với máy chủ đã triển khai.
- Dùng hai tài khoản để thử: tài khoản A không thấy dữ liệu của tài khoản B.
- Thử lúc mất mạng: ứng dụng không thoát và có thông báo rõ ràng.
- Đạt tiêu chí nghiệm thu của việc đó trong bảng phân công.

Các quy tắc sau bắt buộc có test tự động, vì sai thì khó thấy bằng mắt:

| Phần | Trường hợp phải có |
| --- | --- |
| Tasks | Có giờ mà thiếu ngày thì lỗi; hoàn thành hai lần giữ thời điểm đầu; lọc đúng việc của một ngày |
| Subjects | Lịch thứ Hai sinh đúng các ngày thứ Hai trong khoảng áp dụng |
| Reminders | Việc còn 5 giờ chỉ có nhắc trước 2 giờ; việc đã hoàn thành không có nhắc |
| Focus | Gửi lại cùng mã phiên chỉ cộng điểm một lần; chưa đủ điểm thì không tự thưởng được |
| Phân quyền | Đọc dữ liệu của người khác nhận 404 |

## 11. Tạm thời không làm trong bản nộp

Tạm thời không thêm các phần sau, kể cả khi thấy làm nhanh được: đăng nhập Google, Google Calendar, Firebase Cloud Messaging, widget, học kỳ, việc con, tìm kiếm, làm mới token, xóa mềm, kiểm tra phiên bản bản ghi và sửa khi mất mạng.
