# CampusMate - Đặc tả yêu cầu phần mềm

Dec 7, 2026 · @lovell

## 1. Tổng quan

CampusMate là hệ thống trực tuyến giúp sinh viên quản lý việc học ở một nơi: thời khóa biểu, môn học, công việc và bài tập, tài liệu, ghi chú. Ứng dụng còn đồng bộ hạn chót sang Google Calendar và tạo động lực bằng Pomodoro, điểm và mốc quà. Máy chủ xử lý nghiệp vụ và lưu dữ liệu; ứng dụng di động là giao diện và vẫn nhắc đúng giờ khi mất mạng.

### 1.1. Vấn đề cần giải quyết

- Sinh viên dễ quên deadline vì không có nơi nào gom và nhắc đúng lúc.
- Sinh viên khó biết mình đã làm được bao nhiêu và việc nào cần làm trước.

### 1.2. Phạm vi

| Nhóm | Nội dung | Nguồn |
| --- | --- | --- |
| Cốt lõi | Quản lý thời khóa biểu, môn học và bài tập | Đề tài |
| Cốt lõi | Nhắc lịch học và deadline bằng thông báo | Đề tài |
| Cốt lõi | Theo dõi tiến độ hoàn thành bài tập | Đề tài |
| Cốt lõi | Lưu tài liệu và ghi chú theo từng môn | Đề tài |
| Bổ sung | Việc cần làm theo ngày, Google Calendar, Pomodoro và điểm, mốc quà, widget | Bảng phân công của nhóm |
| Nền tảng | Máy chủ xử lý và lưu dữ liệu, tài khoản, đồng bộ giữa các thiết bị | Yêu cầu của nhóm |
| Hỗ trợ | Quản lý học kỳ, màn hình Hôm nay, tìm kiếm, cài đặt | Đề xuất, cần để phần cốt lõi chạy được |
| Mở rộng | Điểm môn và GPA, trợ lý AI… (mục 9.3) | Đề xuất, làm sau |

Bản nộp ngày 12/12/2026 chỉ làm một phần của phạm vi này. Mục 9 nêu rõ phần nào làm, phần nào để sau.

### 1.3. Kiến trúc tổng thể

Hệ thống theo mô hình client–server: ứng dụng di động gọi API của máy chủ và không tự giữ dữ liệu gốc.

&#91;embedded content: Kiến trúc tổng thể của hệ thống\]

- **Máy chủ là nguồn dữ liệu duy nhất.** Một thay đổi chỉ được coi là đã lưu khi máy chủ xác nhận.
- **Nghiệp vụ nằm ở máy chủ.** Ứng dụng chỉ kiểm tra định dạng để báo lỗi sớm; máy chủ luôn kiểm tra lại.
- **Nhắc nhở chạy trên điện thoại.** Máy chủ tính danh sách nhắc, ứng dụng tải về và đặt sẵn với hệ điều hành. Nhờ vậy mất mạng vẫn được nhắc.
- **Thêm, sửa, xóa cần có mạng.** Khi mất mạng, ứng dụng cho xem dữ liệu đã tải và vẫn báo các nhắc đã đặt.
- **Đồng bộ bằng cách tải lại.** Thay đổi từ máy khác hiện ra khi mở ứng dụng, quay lại ứng dụng hoặc kéo để làm mới.

| Phần | Công nghệ | Trạng thái |
| --- | --- | --- |
| Máy chủ | ASP.NET Core trên .NET 10 | Đã chốt |
| Ứng dụng di động | React Native với TypeScript | Đã chốt |
| Đồng bộ lịch | Google Calendar API | Theo bảng phân công |
| Cơ sở dữ liệu | PostgreSQL với EF Core | Đề xuất |
| Nhắc nhở trên máy | expo-notifications; [Notifee đã ngừng bảo trì](https://github.com/invertase/notifee) từ 07/04/2026 | Đề xuất |
| Widget Android | [react-native-android-widget](https://github.com/sAleksovski/react-native-android-widget) | Đề xuất |
| Thông báo đẩy | Firebase Cloud Messaging, chỉ để cập nhật nhắc giữa nhiều máy (TB-11) | Đang cân nhắc |

### 1.4. Giả định và điểm cần chốt

Bản đặc tả này dựa trên các giả định dưới đây. Nếu nhóm hoặc giảng viên chọn khác, các mục ở cột cuối phải sửa theo.

| Điểm cần chốt | Giả định đang dùng | Ảnh hưởng tới |
| --- | --- | --- |
| Nơi đặt máy chủ | Chưa có thông tin; phải chốt trong thứ Ba 08/12 | Mục 9.4 |
| Phân công bản nộp | Đề xuất ở mục 9.2, chờ nhóm đồng ý | Mục 9.2 |
| Giờ nộp ngày 12/12 | Chưa rõ; nhóm hoàn tất trước 22:00 thứ Sáu 11/12 | Mục 9.4 |
| Nền tảng di động | Android 8.0 trở lên, chưa làm iOS | Mục 8, 9 |
| Cơ sở dữ liệu | PostgreSQL | Mục 6 |
| Google Calendar | Làm sau bản nộp; đồng bộ một chiều | Mục 4.6 |
| Firebase Cloud Messaging | Làm sau bản nộp, nếu cần | TB-11, mục 8.1 |

### 1.5. Thuật ngữ

| Thuật ngữ | Ý nghĩa |
| --- | --- |
| Học kỳ | Khoảng thời gian có ngày bắt đầu và kết thúc, chứa các môn học |
| Lịch học | Quy tắc lặp hằng tuần của một môn, ví dụ thứ Hai 07:00–09:30 |
| Buổi học | Một lần học cụ thể vào một ngày, sinh ra từ lịch học |
| Ngoại lệ | Thay đổi của riêng một buổi: nghỉ, dời giờ, đổi phòng hoặc học bù |
| Công việc | Một việc cần làm, có thể gắn môn học hoặc không |
| Bài tập | Công việc có gắn môn học |
| Ngày dự định | Ngày sinh viên định làm công việc, không kèm giờ |
| Hạn chót | Ngày phải xong công việc (deadline), có thể kèm giờ |
| Việc con | Bước nhỏ trong công việc, dùng để tính tiến độ |
| Mốc nhắc | Khoảng thời gian trước giờ học hoặc hạn chót mà điện thoại báo |
| Nhắc trên máy | Thông báo ứng dụng đặt sẵn với hệ điều hành, không cần mạng lúc báo |
| Phiên Pomodoro | Một lượt tập trung chạy hết thời lượng đã đặt |
| Mốc quà | Phần thưởng sinh viên tự đặt, mở khi đủ số điểm |
| Phiên bản bản ghi | Số tăng sau mỗi lần sửa, dùng để phát hiện hai thiết bị cùng sửa một mục |

## 2. Tác nhân và use case

Hệ thống có một tác nhân chính là Sinh viên và ba tác nhân phụ: Hệ điều hành điện thoại báo các nhắc đã đặt, Google cung cấp đăng nhập và Calendar, Dịch vụ email gửi mã xác thực. Mọi use case trừ UC15 đều yêu cầu đã đăng nhập.

&#91;embedded content: Sơ đồ use case tổng quát\]

| Mã | Use case | Mục đích | Mức ưu tiên |
| --- | --- | --- | --- |
| UC01 | Quản lý học kỳ | Tạo, sửa, xóa và chọn học kỳ đang xem | Bắt buộc |
| UC02 | Quản lý môn học | Thêm, sửa, lưu trữ, xóa môn học trong học kỳ | Bắt buộc |
| UC03 | Quản lý lịch học | Khai báo các khung giờ học lặp hằng tuần của môn | Bắt buộc |
| UC04 | Xem thời khóa biểu | Xem buổi học theo ngày hoặc theo tuần | Bắt buộc |
| UC05 | Điều chỉnh một buổi học | Báo nghỉ, dời giờ, đổi phòng, thêm buổi học bù | Nên có |
| UC06 | Quản lý công việc | Thêm, sửa, xóa công việc và bài tập; lên kế hoạch theo ngày | Bắt buộc |
| UC07 | Cập nhật tiến độ công việc | Đánh dấu việc con, đổi phần trăm, hoàn thành, mở lại | Bắt buộc |
| UC08 | Xem thống kê tiến độ | Xem tỉ lệ hoàn thành theo môn và theo học kỳ | Bắt buộc |
| UC09 | Nhận và xử lý nhắc nhở | Nhận nhắc kể cả khi mất mạng, mở chi tiết, nhắc lại sau | Bắt buộc |
| UC10 | Quản lý tài liệu | Thêm tệp hoặc liên kết vào môn, mở, đổi tên, xóa | Bắt buộc |
| UC11 | Quản lý ghi chú | Soạn, sửa, ghim, xóa ghi chú theo môn | Bắt buộc |
| UC12 | Tìm kiếm | Tìm môn học, công việc, tài liệu, ghi chú theo từ khóa | Nên có |
| UC13 | Xem tổng quan hôm nay | Xem buổi học, việc trong ngày và hạn chót sắp tới | Bắt buộc |
| UC14 | Cài đặt | Đổi mốc nhắc mặc định, bật tắt nhắc nhở, chọn giao diện | Bắt buộc |
| UC15 | Đăng ký và đăng nhập | Đăng nhập bằng email hoặc Google, đặt lại mật khẩu khi quên | Bắt buộc |
| UC16 | Quản lý tài khoản | Sửa hồ sơ, đổi mật khẩu, đăng xuất, xóa tài khoản | Bắt buộc |
| UC17 | Đồng bộ Google Calendar | Cấp quyền lịch để việc có ngày và giờ tự thành sự kiện | Bắt buộc |
| UC18 | Tập trung với Pomodoro | Chạy phiên tập trung và nhận điểm theo mức tự đặt | Bắt buộc |
| UC19 | Quản lý mốc quà | Đặt phần thưởng theo số điểm và xác nhận đã tự thưởng | Bắt buộc |
| UC20 | Xem việc trên widget | Xem việc chưa xong trong ngày ngay ở màn hình chính | Bắt buộc |

## 3. Yêu cầu chức năng

Mỗi yêu cầu có mã riêng để đối chiếu khi thiết kế, lập trình và kiểm thử. Mức ưu tiên gồm: **Bắt buộc** (thiếu thì không đạt đề tài hoặc bảng phân công của nhóm), **Nên có** (làm sau khi phần bắt buộc chạy ổn định) và **Có thể** (làm nếu còn thời gian).

### 3.1. Học kỳ (UC01)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| HK-01 | Tạo học kỳ với tên, ngày bắt đầu, ngày kết thúc | Bắt buộc |
| HK-02 | Sửa học kỳ; nếu thu hẹp ngày làm mất buổi học thì cảnh báo trước khi lưu | Bắt buộc |
| HK-03 | Chọn học kỳ đang xem; mọi màn hình chỉ hiện dữ liệu của học kỳ đó | Bắt buộc |
| HK-04 | Xóa học kỳ sau khi xác nhận, kèm toàn bộ dữ liệu bên trong | Bắt buộc |
| HK-05 | Lần đầu đăng nhập, hướng dẫn tạo học kỳ rồi tạo môn học đầu tiên | Nên có |

### 3.2. Môn học (UC02)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| MON-01 | Thêm môn với tên, mã môn, số tín chỉ, giảng viên, màu hiển thị; chỉ tên và màu là bắt buộc | Bắt buộc |
| MON-02 | Tự gợi ý một màu chưa dùng trong học kỳ khi tạo môn | Nên có |
| MON-03 | Sửa thông tin môn; màu và tên mới cập nhật ở mọi màn hình | Bắt buộc |
| MON-04 | Trang chi tiết môn gồm bốn thẻ: Lịch học, Bài tập, Tài liệu, Ghi chú | Bắt buộc |
| MON-05 | Lưu trữ môn: ẩn khỏi danh sách và ngừng nhắc, nhưng giữ dữ liệu | Nên có |
| MON-06 | Xóa môn sau khi xác nhận; hộp thoại nêu rõ số lịch học, bài tập, tài liệu, ghi chú sẽ mất | Bắt buộc |

### 3.3. Thời khóa biểu (UC03, UC04, UC05)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| LH-01 | Thêm lịch học cho môn: thứ, giờ bắt đầu, giờ kết thúc, phòng, hình thức (trực tiếp hoặc trực tuyến) | Bắt buộc |
| LH-02 | Một môn có nhiều lịch học, ví dụ lý thuyết thứ Hai và thực hành thứ Năm | Bắt buộc |
| LH-03 | Giới hạn lịch học trong một khoảng ngày; mặc định là cả học kỳ | Bắt buộc |
| LH-04 | Cảnh báo khi lịch mới trùng giờ với lịch đã có, nêu tên môn bị trùng | Bắt buộc |
| LH-05 | Xem thời khóa biểu theo tuần dạng lưới, mỗi môn một màu, có vạch giờ hiện tại | Bắt buộc |
| LH-06 | Xem thời khóa biểu theo ngày dạng danh sách theo giờ | Bắt buộc |
| LH-07 | Chuyển tuần trước, tuần sau và quay về hôm nay bằng một thao tác | Bắt buộc |
| LH-08 | Điều chỉnh riêng một buổi: nghỉ, dời ngày giờ, đổi phòng; các buổi khác giữ nguyên | Nên có |
| LH-09 | Thêm buổi học bù không thuộc lịch lặp | Nên có |
| LH-10 | Buổi học trực tuyến có đường dẫn lớp học, chạm để mở | Có thể |

### 3.4. Công việc và bài tập (UC06)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| CV-01 | Thêm công việc với tiêu đề, mô tả, mức ưu tiên (Thấp, Trung bình, Cao); chỉ tiêu đề là bắt buộc | Bắt buộc |
| CV-02 | Lưu riêng ngày dự định làm và hạn chót; hạn chót có ngày, giờ là tùy chọn | Bắt buộc |
| CV-03 | Gắn công việc với một môn học để thành bài tập, hoặc để trống | Bắt buộc |
| CV-04 | Phân loại bài tập: bài tập về nhà, đồ án, thuyết trình, kiểm tra, khác | Nên có |
| CV-05 | Thêm, sửa, xóa và sắp xếp việc con trong công việc | Bắt buộc |
| CV-06 | Sửa công việc; đổi hạn chót thì nhắc nhở và sự kiện Google Calendar cập nhật theo | Bắt buộc |
| CV-07 | Xóa công việc, có nút Hoàn tác trong 5 giây | Bắt buộc |
| CV-08 | Xem việc của một ngày bất kỳ, để lên kế hoạch ngày mai từ tối hôm trước | Bắt buộc |
| CV-09 | Danh sách chia nhóm: Quá hạn, Hôm nay, 7 ngày tới, Sau đó, Chưa xếp ngày, Đã hoàn thành | Bắt buộc |
| CV-10 | Lọc theo ngày, trạng thái, môn, mức ưu tiên; sắp xếp theo hạn chót hoặc ưu tiên | Bắt buộc |
| CV-11 | Gắn tài liệu của môn vào bài tập | Nên có |

### 3.5. Tiến độ (UC07, UC08)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| TD-01 | Công việc có việc con: tiến độ tự tính theo số việc con đã xong | Bắt buộc |
| TD-02 | Công việc không có việc con: sinh viên tự chọn tiến độ, mỗi nấc 10% | Bắt buộc |
| TD-03 | Đánh dấu hoàn thành và mở lại công việc từ danh sách hoặc trang chi tiết | Bắt buộc |
| TD-04 | Hiện số bài tập đã xong trên tổng số bài tập của từng môn bằng thanh tiến độ | Bắt buộc |
| TD-05 | Thống kê bài tập theo học kỳ: đang làm, hoàn thành đúng hạn, hoàn thành muộn, quá hạn | Bắt buộc |
| TD-06 | Biểu đồ số công việc hoàn thành theo tuần trong 8 tuần gần nhất | Nên có |

### 3.6. Nhắc nhở (UC09)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| TB-01 | Báo trước giờ học, gồm tên môn, giờ, phòng | Bắt buộc |
| TB-02 | Báo trước hạn chót, gồm tên việc, môn nếu có, thời điểm đến hạn | Bắt buộc |
| TB-03 | Đặt mốc nhắc mặc định chung và chỉnh riêng cho từng lịch học, từng công việc | Bắt buộc |
| TB-04 | Vẫn báo khi mất mạng, khi ứng dụng đã đóng và sau khi điện thoại khởi động lại, với mọi nhắc đã tải về máy | Bắt buộc |
| TB-05 | Chạm thông báo thì mở đúng buổi học hoặc công việc; khi mất mạng thì mở bản đã tải | Bắt buộc |
| TB-06 | Cập nhật nhắc trên máy sau mỗi thay đổi trên máy đó và mỗi lần mở ứng dụng khi có mạng | Bắt buộc |
| TB-07 | Giải thích lý do trước khi xin quyền thông báo; nếu bị từ chối thì hiện cảnh báo và nút mở cài đặt | Bắt buộc |
| TB-08 | Tắt riêng nhắc lịch học hoặc nhắc hạn chót | Bắt buộc |
| TB-09 | Nút trên thông báo: Nhắc lại sau 1 giờ (không cần mạng), Hoàn thành (cần mạng) | Nên có |
| TB-10 | Đặt giờ yên lặng cho nhắc hạn chót | Có thể |
| TB-11 | Cập nhật nhắc trên các máy khác ngay khi có thay đổi, nếu nhóm chọn dùng Firebase Cloud Messaging | Có thể |
| TB-12 | Thông báo tóm tắt mỗi tối: lịch ngày mai và việc dự định làm | Có thể |

### 3.7. Tài liệu (UC10)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| TL-01 | Tải tệp từ điện thoại lên môn: PDF, Word, PowerPoint, Excel, ảnh, văn bản | Bắt buộc |
| TL-02 | Chụp ảnh và tải thẳng lên môn | Nên có |
| TL-03 | Lưu liên kết web kèm tên gợi nhớ | Bắt buộc |
| TL-04 | Mở ảnh trong ứng dụng; tệp khác tải về rồi mở bằng ứng dụng phù hợp trên máy | Bắt buộc |
| TL-05 | Đổi tên, chia sẻ, xóa tài liệu | Bắt buộc |
| TL-06 | Hiện loại tệp, dung lượng, ngày thêm; sắp xếp theo tên hoặc ngày | Bắt buộc |
| TL-07 | Nhận tệp được chia sẻ từ ứng dụng khác và cho chọn môn để lưu | Có thể |
| TL-08 | Hiện tiến trình tải lên; cho hủy và thử lại khi lỗi | Bắt buộc |
| TL-09 | Hiện dung lượng đã dùng trên tổng dung lượng của tài khoản | Nên có |

### 3.8. Ghi chú (UC11)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| GC-01 | Tạo, sửa ghi chú có tiêu đề và nội dung, thuộc một môn | Bắt buộc |
| GC-02 | Tự lưu lên máy chủ khi ngừng gõ 2 giây; phần chưa gửi được giữ làm bản nháp trên máy và gửi lại khi có mạng | Bắt buộc |
| GC-03 | Định dạng cơ bản: đậm, nghiêng, tiêu đề, danh sách | Nên có |
| GC-04 | Ghim ghi chú lên đầu danh sách | Nên có |
| GC-05 | Xóa ghi chú, có nút Hoàn tác trong 5 giây | Bắt buộc |
| GC-06 | Gắn ghi chú với ngày của một buổi học | Có thể |

### 3.9. Tổng quan, tìm kiếm, cài đặt (UC12, UC13, UC14)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| TQ-01 | Màn hình Hôm nay hiện buổi đang học hoặc sắp học và các buổi còn lại trong ngày | Bắt buộc |
| TQ-02 | Màn hình Hôm nay hiện việc quá hạn, việc của hôm nay và việc đến hạn trong 7 ngày tới | Bắt buộc |
| TQ-03 | Nút thêm nhanh công việc, ghi chú, tài liệu | Nên có |
| TK-01 | Tìm theo từ khóa trên tên môn, công việc, tài liệu, ghi chú; không phân biệt hoa thường và dấu tiếng Việt | Nên có |
| CD-01 | Chọn giao diện sáng, tối hoặc theo hệ thống | Nên có |
| CD-02 | Cài đặt nhắc nhở lưu theo tài khoản và áp dụng cho mọi thiết bị; giao diện lưu riêng từng máy | Bắt buộc |

### 3.10. Tài khoản (UC15, UC16)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| ND-01 | Đăng ký bằng họ tên, email, mật khẩu | Bắt buộc |
| ND-02 | Xác thực email bằng mã 6 số | Nên có |
| ND-03 | Đăng nhập và giữ phiên, không phải nhập lại mỗi lần mở ứng dụng | Bắt buộc |
| ND-04 | Đặt lại mật khẩu khi quên bằng mã 6 số gửi qua email | Nên có |
| ND-05 | Đăng xuất; hủy các nhắc đã đặt trên máy đó | Bắt buộc |
| ND-06 | Sửa họ tên, đổi mật khẩu | Bắt buộc |
| ND-07 | Xóa tài khoản cùng toàn bộ dữ liệu sau khi xác nhận lại danh tính | Nên có |
| ND-08 | Xem các thiết bị đang đăng nhập và đăng xuất từ xa | Có thể |
| ND-09 | Đăng nhập bằng tài khoản Google | Bắt buộc |

### 3.11. Kết nối và đồng bộ (mọi use case)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| DB-01 | Gửi mọi thay đổi lên máy chủ; chỉ báo đã lưu khi máy chủ xác nhận | Bắt buộc |
| DB-02 | Đăng nhập trên thiết bị khác thì thấy đủ dữ liệu, kể cả tài liệu | Bắt buộc |
| DB-03 | Tải dữ liệu mới khi mở ứng dụng, quay lại ứng dụng và kéo để làm mới | Bắt buộc |
| DB-04 | Khi mất mạng hoặc máy chủ lỗi: báo rõ, giữ nội dung đang nhập, có nút Thử lại | Bắt buộc |
| DB-05 | Báo khi mục đang sửa đã bị thay đổi trên thiết bị khác, không ghi đè âm thầm | Bắt buộc |
| DB-06 | Khi mất mạng vẫn xem được thời khóa biểu và công việc đã tải, kèm thời điểm cập nhật; khóa các nút thêm, sửa, xóa | Bắt buộc |

### 3.12. Google Calendar (UC17)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| GL-01 | Cấp và thu hồi quyền ghi lịch; đăng nhập Google không tự kéo theo quyền lịch | Bắt buộc |
| GL-02 | Tự tạo sự kiện cho công việc có hạn chót đủ ngày và giờ | Bắt buộc |
| GL-03 | Đổi hạn chót hoặc tiêu đề thì cập nhật đúng sự kiện cũ | Bắt buộc |
| GL-04 | Xóa công việc hoặc bỏ giờ thì xóa sự kiện tương ứng | Bắt buộc |
| GL-05 | Tự thử lại khi lỗi mà không tạo sự kiện trùng | Bắt buộc |
| GL-06 | Hiện trạng thái đồng bộ của công việc và báo khi cần cấp lại quyền | Bắt buộc |

### 3.13. Pomodoro và điểm (UC18)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| PM-01 | Đặt thời lượng tập trung và số điểm mỗi phiên; lưu theo tài khoản | Bắt buộc |
| PM-02 | Chạy, tạm dừng và bỏ phiên; đồng hồ vẫn đúng khi ứng dụng xuống nền | Bắt buộc |
| PM-03 | Hoàn thành phiên thì cộng điểm theo mức đã đặt | Bắt buộc |
| PM-04 | Xem tổng điểm và các phiên đã hoàn thành | Bắt buộc |
| PM-05 | Phiên hoàn thành khi mất mạng được giữ trên máy và gửi lại khi có mạng | Nên có |
| PM-06 | Cộng điểm khi hoàn thành công việc (BE-16) | Có thể |

### 3.14. Mốc quà (UC19)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| MQ-01 | Thêm, sửa, xóa mốc quà gồm tên phần thưởng và số điểm cần đạt | Bắt buộc |
| MQ-02 | Tự mở mốc khi tổng điểm đạt số điểm của mốc | Bắt buộc |
| MQ-03 | Xác nhận Đã tự thưởng một lần cho mỗi mốc đã mở | Bắt buộc |
| MQ-04 | Hiện số điểm còn thiếu tới mốc kế tiếp | Nên có |

### 3.15. Widget (UC20)

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| WG-01 | Hiện các việc chưa hoàn thành của hôm nay trên màn hình chính | Bắt buộc |
| WG-02 | Chạm một việc thì mở trang chi tiết trong ứng dụng | Bắt buộc |
| WG-03 | Khi mất mạng thì hiện dữ liệu gần nhất; khi chưa đăng nhập thì hiện lời nhắc đăng nhập | Nên có |

## 4. Quy tắc nghiệp vụ

Máy chủ kiểm tra mọi quy tắc dưới đây; ứng dụng chỉ kiểm tra trước một phần để báo lỗi sớm. Con số cụ thể như 30 phút hay 50 MB là giá trị đề xuất, nhóm có thể đổi.

### 4.1. Học kỳ, môn học, lịch học

| Mã | Quy tắc |
| --- | --- |
| QT-01 | Ngày kết thúc học kỳ phải sau ngày bắt đầu. Mỗi tài khoản có đúng một học kỳ đang xem nếu đã tạo ít nhất một học kỳ. |
| QT-02 | Mỗi môn thuộc đúng một học kỳ. Mã môn, nếu có nhập, không trùng trong cùng học kỳ. |
| QT-03 | Giờ kết thúc phải sau giờ bắt đầu trong cùng ngày. Khoảng áp dụng của lịch học nằm trong học kỳ. |
| QT-04 | Hai buổi trùng giờ khi cùng ngày và buổi này bắt đầu trước lúc buổi kia kết thúc, xét cả hai chiều. Buổi này kết thúc 09:30, buổi kia bắt đầu 09:30 thì không tính là trùng. Ứng dụng cảnh báo nhưng vẫn cho lưu. |
| QT-05 | Buổi học được tính ra từ lịch học. Ngoại lệ của một ngày được ưu tiên hơn lịch học của ngày đó. Buổi báo nghỉ không gửi nhắc và không tính trùng giờ. |

### 4.2. Công việc và tiến độ

&#91;embedded content: Sơ đồ trạng thái của công việc\]

| Mã | Quy tắc |
| --- | --- |
| QT-06 | Công việc có ba trạng thái: Chưa làm, Đang làm, Hoàn thành. Hoàn thành chỉ có khi sinh viên đánh dấu. Khi chưa đánh dấu, tiến độ 0% là Chưa làm, lớn hơn 0% là Đang làm. |
| QT-07 | Quá hạn không phải trạng thái được lưu. Công việc quá hạn khi đã qua hạn chót mà chưa Hoàn thành. Không có hạn chót thì không bao giờ quá hạn. |
| QT-08 | Có việc con: tiến độ = số việc con đã xong ÷ tổng số việc con × 100, làm tròn đến số nguyên. Ví dụ xong 2 trên 3 việc con là 67%. |
| QT-09 | Xong việc con cuối cùng, hoặc chọn 100%, thì ứng dụng hỏi có đánh dấu Hoàn thành không; không tự chuyển. |
| QT-10 | Đánh dấu Hoàn thành khi còn việc con chưa xong thì phải xác nhận. Công việc Hoàn thành luôn hiện 100%. Mở lại thì tiến độ và trạng thái tính lại theo QT-06 và QT-08. |
| QT-11 | Hoàn thành đúng hạn khi thời điểm hoàn thành không muộn hơn hạn chót; ngược lại là hoàn thành muộn. |
| QT-12 | Tỉ lệ hoàn thành của môn = số bài tập Hoàn thành ÷ tổng số bài tập. Môn chưa có bài tập thì hiện "Chưa có bài tập", không hiện 0%. Công việc không gắn môn không tính vào tỉ lệ này. |
| QT-27 | Việc của một ngày gồm công việc có ngày dự định là ngày đó, và công việc không có ngày dự định nhưng hạn chót rơi vào ngày đó. Widget và ứng dụng dùng chung quy tắc này. |
| QT-28 | Hạn chót không có giờ được tính là 23:59 của ngày đó. Ngày dự định sau hạn chót thì cảnh báo nhưng vẫn cho lưu. |

### 4.3. Nhắc nhở

| Mã | Quy tắc |
| --- | --- |
| QT-13 | Mặc định nhắc trước giờ học 30 phút; nhắc trước hạn chót 1 ngày và 2 giờ. Mỗi lịch học hoặc công việc có tối đa 5 mốc nhắc. |
| QT-14 | Mốc nhắc đã qua tại lúc lưu thì bỏ qua. Ví dụ tạo công việc còn 5 giờ nữa đến hạn thì chỉ còn mốc 2 giờ. |
| QT-15 | Hoàn thành hoặc xóa công việc, báo nghỉ buổi học, lưu trữ môn thì hủy các nhắc liên quan. Mở lại hoặc đổi thời gian thì đặt lại. |
| QT-16 | Nhắc hạn chót rơi vào giờ yên lặng thì lùi đến lúc hết giờ yên lặng. Nếu lúc đó đã quá hạn chót thì báo đúng mốc ban đầu. Nhắc lịch học luôn báo đúng giờ. |
| QT-20 | Máy chủ tính danh sách nhắc của 14 ngày tới; ứng dụng đặt đúng danh sách đó trên máy. Mỗi nhắc có mã cố định, nên tải lại thì thay thế chứ không báo hai lần. |
| QT-29 | Thay đổi làm trên máy A chỉ cập nhật nhắc trên máy B khi máy B mở ứng dụng và có mạng. Trước lúc đó, máy B có thể báo theo lịch cũ. TB-11 khắc phục giới hạn này khi máy B có mạng. |

### 4.4. Tài liệu và xóa dữ liệu

| Mã | Quy tắc |
| --- | --- |
| QT-17 | Mỗi tệp tối đa 50 MB, mỗi tài khoản tối đa 500 MB. Tệp được lưu trên máy chủ, nên xóa tệp gốc ở điện thoại không ảnh hưởng. |
| QT-18 | Xóa môn thì xóa lịch học, bài tập, ghi chú, tài liệu và tệp trên máy chủ. Xóa công việc thì xóa việc con, mốc nhắc và sự kiện trên Google Calendar, nhưng tài liệu đã gắn vẫn ở lại môn. |
| QT-19 | Máy chủ ẩn mục bị xóa ngay để có thể Hoàn tác, và xóa hẳn cùng tệp sau 30 ngày. Tệp đã ẩn không tính vào dung lượng. Xóa tài khoản thì không đăng nhập được ngay, dữ liệu xóa hẳn sau 30 ngày. |

### 4.5. Tài khoản và đồng bộ

| Mã | Quy tắc |
| --- | --- |
| QT-21 | Mỗi email chỉ có một tài khoản, không phân biệt hoa thường. Mật khẩu từ 8 ký tự. Sai mật khẩu 5 lần liên tiếp thì khóa đăng nhập 15 phút. |
| QT-22 | Mã gửi qua email có hiệu lực 10 phút và dùng một lần. Đặt lại hoặc đổi mật khẩu thì đăng xuất mọi thiết bị khác. |
| QT-23 | Sinh viên chỉ đọc và sửa được dữ liệu của mình. Yêu cầu tới dữ liệu của người khác được trả lời như thể dữ liệu không tồn tại. |
| QT-24 | Yêu cầu sửa phải gửi kèm phiên bản bản ghi đã đọc. Nếu máy chủ đang giữ phiên bản mới hơn thì từ chối; ứng dụng hiện bản mới và giữ nội dung vừa nhập để sinh viên chọn. |
| QT-25 | Gửi lại cùng một yêu cầu tạo do mạng chập chờn không được tạo hai bản ghi. Ứng dụng sinh sẵn mã định danh, máy chủ nhận ra mã đã có. |
| QT-26 | Lịch học và hạn chót tính theo múi giờ của tài khoản, mặc định là giờ Việt Nam. Thời điểm nhắc trong API ghi theo giờ UTC; ngày dự định chỉ là ngày, không đổi theo múi giờ. |
| QT-30 | Đăng nhập Google có email trùng với tài khoản đã xác thực email thì dùng chung tài khoản đó. Nếu tài khoản cũ chưa xác thực email thì bỏ mật khẩu cũ và đăng xuất các máy khác trước khi ghép. |

### 4.6. Google Calendar

| Mã | Quy tắc |
| --- | --- |
| QT-31 | Khi tài khoản đã cấp quyền lịch, mỗi công việc có hạn chót đủ ngày và giờ có đúng một sự kiện. Sự kiện bắt đầu lúc hạn chót và dài 30 phút. |
| QT-32 | Máy chủ sinh mã sự kiện và lưu lại trước khi gọi Google, nên thử lại vẫn dùng đúng mã đó. Xóa sự kiện rồi tạo lại thì sinh mã mới. |
| QT-33 | Lưu công việc không chờ Google. Bộ xử lý nền đồng bộ sau, lỗi tạm thời thì thử lại tối đa 5 lần với khoảng chờ tăng dần. |
| QT-34 | Mất quyền lịch thì dừng đồng bộ và yêu cầu sinh viên cấp lại. Cấp xong thì đồng bộ các công việc còn chờ. |
| QT-35 | Đồng bộ một chiều: sửa trực tiếp trên Google Calendar không đổi công việc. Hoàn thành công việc thì giữ nguyên sự kiện. |

### 4.7. Pomodoro, điểm và mốc quà

| Mã | Quy tắc |
| --- | --- |
| QT-36 | Thời lượng tập trung từ 5 đến 120 phút, mặc định 25 phút. Số điểm mỗi phiên từ 1 đến 100, mặc định 5 điểm. |
| QT-37 | Chỉ phiên chạy hết thời lượng mới được ghi nhận và cộng điểm. Phiên bỏ giữa chừng không có điểm. |
| QT-38 | Điểm của phiên lấy theo mức đang đặt lúc bắt đầu. Đổi mức sau đó không đổi điểm đã nhận. |
| QT-39 | Mỗi phiên có mã do ứng dụng sinh. Gửi lại cùng mã chỉ ghi nhận một lượt cộng điểm. |
| QT-40 | Tổng điểm là tổng mọi lượt cộng. Tự thưởng không trừ điểm: nhận quà ở mốc 50 rồi vẫn tích lũy tiếp đến mốc 100. |
| QT-41 | Mốc quà mở khi tổng điểm lớn hơn hoặc bằng số điểm của mốc. Mỗi mốc xác nhận Đã tự thưởng đúng một lần; sau đó không sửa được số điểm. |
| QT-42 | Nếu làm BE-16, mỗi công việc chỉ cộng điểm một lần. Mở lại rồi hoàn thành lần nữa không cộng thêm. |

## 5. Đặc tả use case chính

Mười use case dưới đây có nhiều nhánh xử lý nhất nên được đặc tả đầy đủ. Các use case còn lại là thao tác thêm, sửa, xóa, xem thông thường, đã đủ rõ ở mục 3 và 4.

Trong các luồng, "hệ thống" gồm cả ứng dụng và máy chủ. Trừ UC15, mọi use case có tiền điều kiện chung là đã đăng nhập và có mạng; riêng UC09 và UC20 không cần mạng. Ba nhánh ngoại lệ sau áp dụng cho mọi bước gọi máy chủ:

- **Mất mạng hoặc máy chủ lỗi:** báo lỗi, giữ nội dung đang nhập, cho thử lại (DB-04, QT-25).
- **Phiên hết hạn:** ứng dụng tự gia hạn phiên. Không gia hạn được thì mở màn hình đăng nhập.
- **Mục đã bị sửa trên thiết bị khác:** xử lý theo QT-24.

### 5.1. UC03 – Thêm lịch học

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Đã có học kỳ và môn học |
| Hậu điều kiện | Lịch học được lưu, buổi học hiện trên thời khóa biểu, nhắc nhở được đặt |
| Yêu cầu liên quan | LH-01 đến LH-04, TB-01, TB-03 |

**Luồng chính**

1. Sinh viên mở thẻ Lịch học của môn và chọn Thêm lịch.
2. Hệ thống hiện biểu mẫu; khoảng ngày áp dụng điền sẵn theo học kỳ, mốc nhắc điền sẵn theo cài đặt.
3. Sinh viên nhập thứ, giờ bắt đầu, giờ kết thúc, phòng, hình thức rồi chọn Lưu.
4. Hệ thống kiểm tra dữ liệu theo QT-03 và kiểm tra trùng giờ theo QT-04.
5. Máy chủ lưu lịch học; ứng dụng tải lại danh sách nhắc và đặt trên máy.
6. Hệ thống quay lại thẻ Lịch học và hiện lịch vừa thêm.

**Luồng thay thế và ngoại lệ**

- **4a. Dữ liệu sai:** báo lỗi ngay dưới ô sai, giữ nguyên nội dung đã nhập, quay lại bước 3.
- **4b. Trùng giờ:** nêu tên môn và khung giờ bị trùng. Sinh viên chọn Vẫn lưu (sang bước 5) hoặc Sửa lại (về bước 3).
- **5a. Chưa có quyền thông báo:** vẫn lưu lịch, sau đó xin quyền theo TB-07.

### 5.2. UC05 – Điều chỉnh một buổi học

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Buổi học đang hiện trên thời khóa biểu |
| Hậu điều kiện | Chỉ buổi được chọn thay đổi; nhắc của buổi đó được cập nhật |
| Yêu cầu liên quan | LH-08, LH-09 |

**Luồng chính**

1. Sinh viên chạm một buổi học trên thời khóa biểu và chọn Điều chỉnh buổi này.
2. Hệ thống hiện ba lựa chọn: Báo nghỉ, Dời ngày giờ, Đổi phòng.
3. Sinh viên chọn một mục, nhập thông tin mới nếu cần rồi xác nhận.
4. Hệ thống kiểm tra giờ và trùng lịch, sau đó lưu ngoại lệ cho ngày đó.
5. Hệ thống hủy nhắc cũ, đặt nhắc mới nếu buổi vẫn diễn ra, và đánh dấu buổi đã điều chỉnh.

**Luồng thay thế và ngoại lệ**

- **1a. Thêm buổi học bù:** sinh viên chọn môn và nhập ngày, giờ, phòng; tiếp tục ở bước 4.
- **1b. Buổi đã điều chỉnh trước đó:** có thêm lựa chọn Khôi phục về lịch gốc, xóa ngoại lệ.
- **4a. Trùng giờ:** xử lý như 4b của UC03.

### 5.3. UC06 – Thêm công việc

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Chỉ cần tiền điều kiện chung |
| Hậu điều kiện | Công việc được lưu ở trạng thái Chưa làm; nhắc được đặt và sự kiện lịch được xếp hàng nếu đủ điều kiện |
| Yêu cầu liên quan | CV-01 đến CV-05, CV-08, TB-02, TB-03, GL-02 |

**Luồng chính**

1. Sinh viên chọn Thêm công việc từ màn hình Hôm nay, danh sách công việc hoặc trang môn học.
2. Hệ thống hiện biểu mẫu. Mở từ trang môn thì môn được chọn sẵn; mở từ một ngày thì ngày dự định điền sẵn ngày đó.
3. Sinh viên nhập tiêu đề; tùy chọn nhập mô tả, môn học, ngày dự định, hạn chót, ưu tiên, việc con, mốc nhắc.
4. Sinh viên chọn Lưu.
5. Máy chủ kiểm tra tiêu đề, ngày và quyền với môn học, rồi lưu công việc.
6. Nếu hạn chót có giờ và đã cấp quyền lịch, máy chủ xếp hàng tạo sự kiện (UC17).
7. Ứng dụng hiện công việc trong đúng nhóm ngày, tải lại danh sách nhắc và cập nhật widget.

**Luồng thay thế và ngoại lệ**

- **4a. Thoát khi chưa lưu:** hỏi có bỏ thay đổi không.
- **5a. Thiếu tiêu đề, hoặc có giờ mà thiếu ngày hạn:** báo lỗi dưới ô sai, quay lại bước 3.
- **5b. Hạn chót đã qua:** hỏi xác nhận. Nếu đồng ý thì lưu, công việc hiện ở nhóm Quá hạn và không đặt nhắc.
- **5c. Ngày dự định sau hạn chót:** cảnh báo theo QT-28, vẫn cho lưu.

### 5.4. UC07 – Cập nhật tiến độ công việc

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Công việc đã tồn tại |
| Hậu điều kiện | Tiến độ, trạng thái, thống kê và nhắc nhở khớp nhau |
| Yêu cầu liên quan | TD-01 đến TD-05 |

**Luồng chính**

1. Sinh viên mở chi tiết công việc và đánh dấu xong một việc con.
2. Máy chủ tính lại tiến độ theo QT-08 và trạng thái theo QT-06, rồi lưu.
3. Ứng dụng cập nhật thanh tiến độ.
4. Nếu mọi việc con đã xong, ứng dụng hỏi có đánh dấu Hoàn thành không.
5. Sinh viên đồng ý. Máy chủ ghi thời điểm hoàn thành; ứng dụng hủy nhắc trên máy, cập nhật thống kê và widget.

**Luồng thay thế và ngoại lệ**

- **1a. Công việc không có việc con:** sinh viên kéo thanh tiến độ theo nấc 10%. Chọn 100% thì sang bước 4.
- **1b. Hoàn thành trực tiếp:** nếu còn việc con chưa xong thì xác nhận theo QT-10, sau đó sang bước 5.
- **1c. Mở lại công việc đã hoàn thành:** xóa thời điểm hoàn thành, tính lại tiến độ và đặt lại các nhắc chưa qua.
- **5a. Sinh viên từ chối:** công việc giữ trạng thái Đang làm với tiến độ 100%.

### 5.5. UC09 – Nhận và xử lý nhắc nhở

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên; Hệ điều hành (phụ) |
| Kích hoạt | Đến thời điểm của một nhắc đã đặt trên máy |
| Tiền điều kiện | Đã đăng nhập, đã cấp quyền thông báo, nhắc đã được tải về máy. Không cần mạng |
| Hậu điều kiện | Sinh viên nhận được thông báo |
| Yêu cầu liên quan | TB-01 đến TB-06, TB-09 |

**Luồng chính**

1. Khi có mạng, ứng dụng tải danh sách nhắc của 14 ngày tới và đặt với hệ điều hành, thay cho các nhắc cũ.
2. Đến giờ, hệ điều hành hiện thông báo, dù ứng dụng đã đóng hoặc máy đang mất mạng.
3. Sinh viên chạm thông báo.
4. Ứng dụng mở đúng buổi học hoặc công việc, và tải bản mới nhất nếu có mạng.

**Luồng thay thế và ngoại lệ**

- **1a. Không tải được danh sách mới:** giữ nguyên các nhắc đã đặt.
- **1b. Điện thoại khởi động lại:** ứng dụng đặt lại nhắc từ danh sách đã lưu trên máy, không cần mạng.
- **2a. Máy tắt nguồn lúc đến giờ:** nhắc bị lỡ không báo bù; công việc vẫn hiện ở màn hình Hôm nay.
- **3a. Chọn Nhắc lại sau 1 giờ:** ứng dụng đặt thêm một nhắc trên máy, không cần mạng.
- **3b. Chọn Hoàn thành:** có mạng thì máy chủ đánh dấu hoàn thành và các nhắc còn lại bị hủy. Mất mạng thì báo cần có mạng và giữ thông báo.
- **4a. Mục đã bị xóa trên máy khác:** báo mục không còn tồn tại và cập nhật lại danh sách nhắc.

### 5.6. UC10 – Thêm tài liệu vào môn

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Đã có môn học |
| Hậu điều kiện | Tệp nằm trên máy chủ và hiện ở thẻ Tài liệu trên mọi thiết bị |
| Yêu cầu liên quan | TL-01, TL-02, TL-03, TL-08 |

**Luồng chính**

1. Sinh viên mở thẻ Tài liệu của môn và chọn Thêm.
2. Hệ thống hiện ba lựa chọn: Chọn tệp, Chụp ảnh, Thêm liên kết.
3. Sinh viên chọn một hoặc nhiều tệp.
4. Hệ thống kiểm tra loại tệp, dung lượng tệp và dung lượng còn lại của tài khoản.
5. Ứng dụng tải tệp lên và hiện tiến trình của từng tệp.
6. Máy chủ kiểm tra lại, lưu tệp và thông tin tệp; tài liệu hiện trong danh sách.

**Luồng thay thế và ngoại lệ**

- **2a. Thêm liên kết:** sinh viên nhập địa chỉ và tên; hệ thống kiểm tra địa chỉ hợp lệ rồi lưu.
- **2b. Từ chối quyền camera:** giải thích và giữ hai lựa chọn còn lại.
- **4a. Tệp không hỗ trợ hoặc quá 50 MB:** bỏ qua tệp đó, nêu tên và lý do, vẫn tải các tệp hợp lệ.
- **4b. Tài khoản hết dung lượng:** không tải lên, báo dung lượng đã dùng và dung lượng cần thêm.
- **5a. Mất kết nối giữa chừng:** đánh dấu tệp bị lỗi và hiện nút Thử lại. Máy chủ không giữ tệp dở dang.
- **5b. Sinh viên hủy:** dừng tải và bỏ tệp đó.

### 5.7. UC15 – Đăng ký và đăng nhập

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên; Google và Dịch vụ email (phụ) |
| Tiền điều kiện | Có mạng, chưa đăng nhập trên thiết bị |
| Hậu điều kiện | Thiết bị có phiên đăng nhập; dữ liệu và nhắc nhở đã tải về máy |
| Yêu cầu liên quan | ND-01 đến ND-04, ND-09 |

**Luồng chính: đăng nhập**

1. Sinh viên nhập email, mật khẩu và chọn Đăng nhập.
2. Máy chủ kiểm tra tài khoản và mật khẩu.
3. Máy chủ tạo phiên cho thiết bị; ứng dụng cất phiên vào vùng lưu trữ bảo mật của điện thoại.
4. Ứng dụng tải dữ liệu và danh sách nhắc, rồi đặt nhắc trên máy.
5. Ứng dụng mở màn hình Hôm nay.

**Luồng thay thế và ngoại lệ**

- **1a. Đăng nhập bằng Google:** sinh viên chọn tài khoản Google; máy chủ kiểm tra mã định danh do Google cấp, tìm hoặc tạo tài khoản theo QT-30. Sau đó sang bước 3.
- **1b. Chưa có tài khoản:** sinh viên nhập họ tên, email, mật khẩu. Máy chủ kiểm tra theo QT-21, tạo tài khoản và gửi mã xác thực nếu làm ND-02. Sau đó sang bước 3.
- **1c. Quên mật khẩu:** sinh viên nhập email, nhận mã, nhập mã và mật khẩu mới. Ứng dụng luôn trả lời giống nhau dù email có tồn tại hay không.
- **2a. Sai email hoặc mật khẩu:** báo chung một câu, không nói rõ phần nào sai.
- **2b. Sai 5 lần liên tiếp:** khóa đăng nhập 15 phút và báo thời gian còn lại.
- **4a. Chưa cấp quyền thông báo:** vẫn đăng nhập bình thường, xin quyền sau theo TB-07.
- **5a. Tài khoản chưa có học kỳ:** mở màn hình Chào mừng để tạo học kỳ đầu tiên.

### 5.8. UC17 – Đồng bộ Google Calendar

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên; Google (phụ) |
| Tiền điều kiện | Sinh viên có tài khoản Google |
| Hậu điều kiện | Mỗi công việc có hạn chót đủ ngày và giờ có đúng một sự kiện |
| Yêu cầu liên quan | GL-01 đến GL-06 |

**Luồng chính**

1. Sinh viên mở Cài đặt và chọn Kết nối Google Calendar.
2. Google hiện màn hình xin quyền; sinh viên đồng ý.
3. Ứng dụng gửi mã ủy quyền lên máy chủ; máy chủ đổi lấy quyền truy cập và lưu ở dạng mã hóa.
4. Máy chủ xếp hàng các công việc chưa hoàn thành, có giờ và chưa đến hạn.
5. Bộ xử lý nền tạo sự kiện theo QT-31, QT-32 và ghi trạng thái Đã đồng bộ.
6. Về sau, mỗi lần thêm, sửa, xóa công việc, máy chủ xếp hàng thay đổi tương ứng.

**Luồng thay thế và ngoại lệ**

- **2a. Sinh viên từ chối quyền:** giữ trạng thái chưa kết nối; mọi chức năng khác vẫn chạy.
- **5a. Google lỗi tạm thời hoặc quá thời gian chờ:** thử lại theo QT-33, vẫn dùng mã sự kiện cũ.
- **5b. Google báo mã sự kiện đã tồn tại:** lần gọi trước đã thành công; chuyển sang cập nhật sự kiện đó.
- **5c. Quyền hết hạn hoặc bị thu hồi:** xử lý theo QT-34.
- **6a. Sinh viên ngắt kết nối:** hỏi có xóa các sự kiện đã tạo không, rồi thu hồi quyền.

### 5.9. UC18 – Hoàn thành một phiên Pomodoro

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Đã có thời lượng và mức điểm, mặc định theo QT-36 |
| Hậu điều kiện | Phiên được ghi nhận một lần và tổng điểm tăng đúng mức đã đặt |
| Yêu cầu liên quan | PM-01 đến PM-05 |

**Luồng chính**

1. Sinh viên mở màn hình Tập trung và chọn Bắt đầu.
2. Ứng dụng sinh mã phiên, ghi thời lượng và mức điểm hiện tại, rồi đếm ngược.
3. Hết giờ, điện thoại báo và ứng dụng gửi phiên lên máy chủ.
4. Máy chủ kiểm tra phiên theo QT-36, QT-37 và QT-39, cộng điểm và trả về tổng điểm.
5. Ứng dụng hiện số điểm vừa nhận và mốc quà vừa mở, nếu có.

**Luồng thay thế và ngoại lệ**

- **2a. Tạm dừng:** đồng hồ dừng; thời gian tạm dừng không tính vào phiên.
- **2b. Bỏ phiên:** hỏi xác nhận; phiên không được ghi nhận.
- **3a. Mất mạng:** giữ phiên trên máy và gửi lại sau theo PM-05.
- **4a. Mã phiên đã có:** không cộng thêm, trả về kết quả của lần trước.

### 5.10. UC19 – Tự thưởng khi đạt mốc quà

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Sinh viên |
| Tiền điều kiện | Đã tạo ít nhất một mốc quà |
| Hậu điều kiện | Mốc được ghi là Đã tự thưởng; tổng điểm giữ nguyên |
| Yêu cầu liên quan | MQ-01 đến MQ-04 |

**Luồng chính**

1. Sinh viên mở màn hình Mốc quà.
2. Hệ thống hiện các mốc theo số điểm tăng dần, kèm trạng thái Chưa đạt, Đã mở hoặc Đã tự thưởng.
3. Sinh viên chọn một mốc Đã mở và xác nhận Đã tự thưởng.
4. Máy chủ kiểm tra đủ điểm và chưa xác nhận, rồi ghi thời điểm tự thưởng.
5. Hệ thống hiện mốc kế tiếp và số điểm còn thiếu.

**Luồng thay thế và ngoại lệ**

- **4a. Chưa đủ điểm:** từ chối và nêu số điểm còn thiếu.
- **4b. Mốc đã được xác nhận trước đó:** không ghi lại, giữ thời điểm cũ.

## 6. Dữ liệu, API và module backend

### 6.1. Mô hình dữ liệu

Dữ liệu gồm 18 bảng trong cơ sở dữ liệu của máy chủ; nội dung tệp nằm riêng trong kho tệp. Buổi học không có bảng riêng vì máy chủ tính ra từ lịch học và ngoại lệ, nhờ vậy sửa một lịch là cả học kỳ cập nhật.

&#91;embedded content: Quan hệ giữa các bảng dữ liệu\]

Mọi bảng có khóa chính `id` kiểu UUID, trừ CaiDat, LienKetLich và DongBoLich. Các bảng từ HocKy đến MocQua có thêm `ngay_tao`, `ngay_cap_nhat`, `phien_ban` (QT-24) và `ngay_xoa` (QT-19). Dấu \* là trường bắt buộc.

| Bảng | Trường | Ràng buộc |
| --- | --- | --- |
| TaiKhoan | email\*, ho\_ten\*, mui\_gio\*, da\_xac\_thuc\*, mat\_khau\_bam, google\_id, so\_lan\_sai\*, khoa\_den, ngay\_tao\*, ngay\_xoa | email và google\_id duy nhất. Có ít nhất một trong hai: mat\_khau\_bam, google\_id |
| ThietBi | tai\_khoan\_id\*, ten\_may\*, ma\_lam\_moi\_bam\*, het\_han\_luc\*, dung\_lan\_cuoi\* | Mỗi dòng là một phiên đăng nhập. Thêm ma\_thiet\_bi nếu dùng Firebase Cloud Messaging |
| MaXacThuc | tai\_khoan\_id\*, ma\_bam\*, muc\_dich\*, het\_han\_luc\*, da\_dung\* | muc\_dich: XAC\_THUC\_EMAIL, DAT\_LAI\_MAT\_KHAU |
| CaiDat | tai\_khoan\_id\*, bat\_nhac\_lich\_hoc\*, bat\_nhac\_han\_chot\*, moc\_lich\_hoc\*, moc\_han\_chot\*, yen\_lang\_tu, yen\_lang\_den, phut\_tap\_trung\*, diem\_moi\_phien\* | tai\_khoan\_id là khóa chính. Hai trường moc là danh sách số phút |
| LienKetLich | tai\_khoan\_id\*, ma\_lam\_moi\_ma\_hoa\*, trang\_thai\*, cap\_quyen\_luc\* | tai\_khoan\_id là khóa chính. trang\_thai: HOAT\_DONG, CAN\_CAP\_LAI |
| HocKy | tai\_khoan\_id\*, ten\*, ngay\_bat\_dau\*, ngay\_ket\_thuc\*, dang\_xem\* | Mỗi tài khoản tối đa một dòng có dang\_xem = đúng |
| MonHoc | hoc\_ky\_id\*, ten\*, mau\*, ma\_mon, so\_tin\_chi, giang\_vien, da\_luu\_tru\* | ma\_mon duy nhất trong học kỳ |
| LichHoc | mon\_hoc\_id\*, thu\*, gio\_bat\_dau\*, gio\_ket\_thuc\*, ap\_dung\_tu\*, ap\_dung\_den\*, phong, hinh\_thuc\*, duong\_dan | gio\_ket\_thuc sau gio\_bat\_dau |
| NgoaiLe | mon\_hoc\_id\*, loai\*, lich\_hoc\_id, ngay\_goc, ngay\_moi, gio\_bat\_dau\_moi, gio\_ket\_thuc\_moi, phong\_moi | loai: NGHI, THAY\_DOI, HOC\_BU. Cặp lich\_hoc\_id và ngay\_goc là duy nhất; học bù để trống cặp này |
| CongViec | tai\_khoan\_id\*, tieu\_de\*, mo\_ta, mon\_hoc\_id, ngay\_du\_dinh, han\_ngay, han\_gio, loai, uu\_tien\*, tien\_do\_tu\_nhap\*, hoan\_thanh\_luc | han\_gio chỉ có khi có han\_ngay. Môn học phải cùng tài khoản. tien\_do\_tu\_nhap từ 0 đến 100, chỉ dùng khi không có việc con |
| ViecCon | cong\_viec\_id\*, noi\_dung\*, da\_xong\*, thu\_tu\* | Xóa theo công việc |
| MocNhac | so\_phut\_truoc\*, lich\_hoc\_id, cong\_viec\_id | Đúng một trong hai khóa ngoại có giá trị |
| TaiLieu | mon\_hoc\_id\*, ten\*, loai\*, duong\_dan\*, kieu\_tep, dung\_luong, cong\_viec\_id | loai: TEP, LIEN\_KET. Với TEP, duong\_dan là vị trí trong kho tệp. Xóa công việc thì cong\_viec\_id về trống |
| GhiChu | mon\_hoc\_id\*, tieu\_de, noi\_dung\*, da\_ghim\*, ngay\_hoc | Xóa theo môn học |
| MocQua | tai\_khoan\_id\*, ten\_qua\*, so\_diem\_can\*, tu\_thuong\_luc | so\_diem\_can lớn hơn 0. Trạng thái mở suy ra từ tổng điểm |
| DongBoLich | cong\_viec\_id\*, ma\_su\_kien\*, trang\_thai\*, so\_lan\_thu\*, thu\_lai\_luc, loi\_cuoi | cong\_viec\_id là khóa chính. trang\_thai: CHO\_GHI, DA\_DONG\_BO, CHO\_XOA, LOI |
| PhienPomodoro | tai\_khoan\_id\*, so\_phut\*, diem\*, bat\_dau\_luc\*, ket\_thuc\_luc\* | id do ứng dụng sinh và duy nhất (QT-39) |
| GiaoDichDiem | tai\_khoan\_id\*, nguon\*, doi\_tuong\_id\*, so\_diem\*, luc\* | nguon: POMODORO, CONG\_VIEC. Cặp nguon và doi\_tuong\_id là duy nhất |

Trạng thái công việc và tình trạng quá hạn không lưu thành cột. Máy chủ suy ra từ hoan\_thanh\_luc, tiến độ và hạn chót theo QT-06 và QT-07, nên chúng không thể lệch nhau. Danh sách nhắc cũng được tính khi ứng dụng gọi API, từ lịch học, công việc và MocNhac. Hạn chót tách hai cột ngày và giờ để phân biệt việc có giờ với việc chỉ có ngày.

### 6.2. API

Ứng dụng và máy chủ trao đổi JSON qua HTTPS, tiền tố chung `/api/v1`. Trừ nhóm `/auth`, mọi yêu cầu phải kèm mã truy cập. Danh sách dưới đây là đề xuất để chia việc; tham số chi tiết sẽ nằm trong tài liệu OpenAPI.

| Nhóm | Đường dẫn | Chức năng |
| --- | --- | --- |
| Xác thực | POST /auth/register, /auth/verify-email, /auth/login, /auth/google, /auth/refresh, /auth/logout, /auth/forgot-password, /auth/reset-password | UC15, đăng xuất |
| Tài khoản | GET, PATCH, DELETE /me; PUT /me/password; GET, PUT /me/settings | UC14, UC16, PM-01 |
| Thiết bị | GET /devices; DELETE /devices/{id} | Đăng xuất từ xa |
| Học kỳ | GET, POST /semesters; PUT, DELETE /semesters/{id}; PUT /semesters/{id}/current | UC01 |
| Môn học | GET, POST /semesters/{id}/subjects; GET, PUT, DELETE /subjects/{id}; PUT /subjects/{id}/archive | UC02 |
| Lịch học | GET, POST /subjects/{id}/schedules; PUT, DELETE /schedules/{id} | UC03 |
| Buổi học | GET /sessions?from=…&to=…; POST /session-exceptions; PUT, DELETE /session-exceptions/{id} | UC04, UC05 |
| Công việc | GET /tasks?date=…&status=…&subjectId=…; POST /tasks; GET, PUT, DELETE /tasks/{id}; POST /tasks/{id}/complete, /reopen, /restore | UC06, UC07, UC20 |
| Việc con | POST /tasks/{id}/subtasks; PATCH, DELETE /subtasks/{id} | UC07 |
| Nhắc nhở | GET /reminders?days=14 | UC09 |
| Tài liệu | GET, POST /subjects/{id}/documents; GET /documents/{id}/download; PATCH, DELETE /documents/{id} | UC10 |
| Ghi chú | GET, POST /subjects/{id}/notes; GET, PUT, DELETE /notes/{id}; POST /notes/{id}/restore | UC11 |
| Google Calendar | GET, POST, DELETE /calendar-connection | UC17 |
| Pomodoro và điểm | GET, POST /pomodoro-sessions; GET /points | UC18 |
| Mốc quà | GET, POST /rewards; PUT, DELETE /rewards/{id}; POST /rewards/{id}/claim | UC19 |
| Tổng hợp | GET /today; GET /statistics?semesterId=…; GET /search?q=… | UC08, UC12, UC13 |

Mọi lỗi trả về cùng một cấu trúc gồm mã lỗi, câu mô tả và danh sách ô nhập sai nếu có.

| Mã HTTP | Khi nào | Ứng dụng xử lý |
| --- | --- | --- |
| 400 | Dữ liệu không hợp lệ | Báo lỗi dưới từng ô |
| 401 | Mã truy cập hết hạn hoặc sai | Gia hạn phiên; không được thì mở đăng nhập |
| 404 | Không tồn tại hoặc không phải dữ liệu của mình | Báo mục không còn, quay lại danh sách |
| 409 | Sai phiên bản (QT-24) hoặc trùng giờ (QT-04), phân biệt bằng mã lỗi | Sai phiên bản: hiện bản mới. Trùng giờ: hỏi, rồi gửi lại kèm xác nhận vẫn lưu |
| 413 | Tệp quá lớn hoặc tài khoản hết dung lượng | Nêu giới hạn và dung lượng đã dùng |
| 429 | Đăng nhập sai hoặc gửi yêu cầu quá nhiều | Báo thời gian phải chờ |
| 5xx | Máy chủ lỗi | Giữ nội dung đang nhập, hiện nút Thử lại |

### 6.3. Module và kiến trúc backend

Backend là một modular monolith: một dự án ASP.NET Core, một cơ sở dữ liệu PostgreSQL và sáu module tách theo thư mục. Cách này để năm người làm song song mà chỉ phải chạy và triển khai một ứng dụng.

&#91;embedded content: Các module backend của bản nộp và hướng phụ thuộc\]

| Module | Entity trong mã (bảng trong đặc tả) | API của bản nộp | Thư mục mobile |
| --- | --- | --- | --- |
| Identity | User (TaiKhoan) | /auth/register, /auth/login, /me | features/auth |
| Subjects | Subject (MonHoc), ClassSchedule (LichHoc) | /subjects, /subjects/{id}/schedules, /schedules/{id}, /sessions | features/subjects |
| Tasks | TaskItem (CongViec) | /tasks, /tasks/{id}/complete, /tasks/{id}/reopen, /tasks/progress | features/tasks |
| Reminders | Không có bảng, tính từ Tasks và Subjects | /reminders | features/reminders |
| Materials | Note (GhiChu), Document (TaiLieu) | /subjects/{id}/notes, /notes/{id}, /subjects/{id}/documents, /documents/{id}, /documents/{id}/download | features/materials |
| Focus | FocusSession (PhienPomodoro), Reward (MocQua), FocusSettings (CaiDat) | /pomodoro-sessions, /points, /rewards, /rewards/{id}/claim, /focus-settings | features/focus |

Cấu trúc thư mục, với Tasks làm mẫu cho các module khác:

```text
CampusMate/
├─ backend/
│  ├─ CampusMate.Api/
│  │  ├─ Program.cs
│  │  ├─ Common/                      người dùng hiện tại, lỗi nghiệp vụ, xử lý lỗi
│  │  ├─ Persistence/                 AppDbContext, Migrations
│  │  └─ Modules/
│  │     ├─ Identity/
│  │     ├─ Subjects/
│  │     ├─ Tasks/
│  │     │  ├─ TaskItem.cs            entity và quy tắc nghiệp vụ
│  │     │  ├─ TaskItemConfiguration.cs
│  │     │  ├─ TaskService.cs         xử lý từng ca sử dụng
│  │     │  ├─ TaskEndpoints.cs       đường dẫn API
│  │     │  ├─ TaskContracts.cs       request và response
│  │     │  ├─ ITaskReader.cs         phần cho module khác gọi
│  │     │  └─ TasksModule.cs         đăng ký module
│  │     ├─ Reminders/
│  │     ├─ Materials/
│  │     └─ Focus/
│  ├─ CampusMate.Tests/
│  └─ compose.yaml
└─ mobile/
   └─ src/
      ├─ api/  components/  navigation/
      └─ features/
```

Một yêu cầu đi theo một chiều: Endpoint nhận và trả HTTP, Service điều phối, Entity giữ quy tắc, AppDbContext lưu dữ liệu.

**Quy ước chung**

- **Quy tắc nằm trong entity.** Ví dụ TaskItem tự từ chối hạn chót có giờ mà thiếu ngày. Endpoint không chứa nghiệp vụ.
- **Module không đọc bảng của module khác.** Cần dữ liệu thì gọi interface, như ISubjectReader hoặc ITaskReader. Chỉ phần cho module khác gọi mới cần interface.
- **Không phụ thuộc vòng.** Tasks gọi Subjects để kiểm tra môn học. Tiến độ theo môn do Tasks trả về ở /tasks/progress, không đặt trong Subjects.
- **Lọc theo người dùng ở một chỗ.** AppDbContext tự lọc mọi bảng có UserId theo người đang đăng nhập, nên không ai quên kiểm tra quyền (QT-23).
- **Một người quản migration.** Thai Dong tạo migration đầu tiên cho cả 9 bảng trong thứ Ba. Sau đó ai cần đổi bảng thì báo nhóm, mỗi lúc chỉ một người tạo migration.
- **Program.cs khai báo sẵn cả sáu module từ đầu.** Mỗi người chỉ sửa trong thư mục của mình, nên ít xung đột khi gộp mã.

Bộ quy tắc đầy đủ khi viết mã: Quy tắc triển khai

Xóa môn học thì cơ sở dữ liệu tự xóa lịch học, bài tập, ghi chú và tài liệu bằng khóa ngoại. Tệp trên đĩa của các tài liệu đó chưa được dọn trong bản nộp. Google Calendar sau này là một module mới có bộ xử lý nền riêng.

### 6.4. Class diagram

The submission has nine entities. Every entity except User carries a UserId, so AppDbContext can filter all queries in one place.

&#91;image: Domain class diagram: nine entities, their enums and relationships\]

Modules call each other only through ISubjectReader and ITaskReader. Agree on these two interfaces before writing the services.

&#91;image: Service class diagram: services, interfaces and dependencies by module\]

## 7. Màn hình và điều hướng

Thanh điều hướng dưới cùng có năm mục: Hôm nay, Lịch, Công việc, Môn học, Tập trung. Tìm kiếm, Thống kê và Cài đặt mở từ góc trên của màn hình Hôm nay.

| Mã | Màn hình | Nội dung chính | Mở từ | Use case |
| --- | --- | --- | --- | --- |
| MH01 | Chào mừng | Giới thiệu, tạo học kỳ và môn đầu tiên | Đăng nhập khi chưa có học kỳ | UC01, UC02 |
| MH02 | Hôm nay | Buổi sắp tới, lịch trong ngày, việc hôm nay, việc quá hạn và sắp đến hạn, nút thêm nhanh | Thanh điều hướng | UC13 |
| MH03 | Thời khóa biểu | Lưới tuần, danh sách ngày | Thanh điều hướng | UC04 |
| MH04 | Chi tiết buổi học | Giờ, phòng, giảng viên, nút điều chỉnh | MH02, MH03, thông báo | UC05 |
| MH05 | Danh sách công việc | Nhóm theo ngày, chọn ngày, bộ lọc, sắp xếp | Thanh điều hướng | UC06 |
| MH06 | Chi tiết công việc | Ngày dự định, hạn chót, tiến độ, việc con, tài liệu, mốc nhắc, trạng thái đồng bộ lịch | MH02, MH05, MH09, thông báo, widget | UC07 |
| MH07 | Thêm hoặc sửa công việc | Biểu mẫu công việc | MH02, MH05, MH06, MH09 | UC06 |
| MH08 | Danh sách môn học | Thẻ môn có màu và thanh tiến độ; chọn học kỳ | Thanh điều hướng | UC01, UC02 |
| MH09 | Chi tiết môn học | Bốn thẻ: Lịch học, Bài tập, Tài liệu, Ghi chú | MH08 | UC02, UC10, UC11 |
| MH10 | Thêm hoặc sửa lịch học | Biểu mẫu lịch học | MH09 | UC03 |
| MH11 | Soạn ghi chú | Tiêu đề, nội dung, thanh định dạng | MH02, MH09 | UC11 |
| MH12 | Thống kê | Số liệu học kỳ, tiến độ từng môn, biểu đồ tuần | MH02 | UC08 |
| MH13 | Tìm kiếm | Ô tìm kiếm, kết quả nhóm theo loại | MH02 | UC12 |
| MH14 | Cài đặt | Nhắc nhở, Pomodoro, giao diện, kết nối Google Calendar, lối vào tài khoản | MH02 | UC14, UC17 |
| MH15 | Đăng nhập | Email, mật khẩu, nút Google, lối sang đăng ký và quên mật khẩu | Mở ứng dụng khi chưa có phiên | UC15 |
| MH16 | Đăng ký | Họ tên, email, mật khẩu, nhập mã xác thực | MH15 | UC15 |
| MH17 | Quên mật khẩu | Nhập email, nhập mã và mật khẩu mới | MH15 | UC15 |
| MH18 | Tài khoản | Hồ sơ, đổi mật khẩu, dung lượng đã dùng, đăng xuất, xóa tài khoản | MH14 | UC16 |
| MH19 | Tập trung | Đồng hồ Pomodoro, tổng điểm, phiên đã hoàn thành | Thanh điều hướng | UC18 |
| MH20 | Mốc quà | Danh sách mốc, số điểm còn thiếu, nút Đã tự thưởng | MH19 | UC19 |
| MH21 | Widget việc hôm nay | Việc chưa hoàn thành trong ngày | Màn hình chính của điện thoại | UC20 |

Mỗi màn hình danh sách phải có đủ bốn trạng thái: đang tải, có dữ liệu, trống và lỗi kết nối. Trạng thái trống kèm nút thêm mục đầu tiên; trạng thái lỗi kèm nút Thử lại.

## 8. Yêu cầu phi chức năng

Nhắc đúng giờ và không lộ dữ liệu giữa các tài khoản là hai yêu cầu quan trọng nhất. Các ngưỡng dưới đây là mục tiêu đề xuất, đo với tài khoản có 10 môn, 200 bài tập và 200 ghi chú.

| Mã | Nhóm | Yêu cầu |
| --- | --- | --- |
| PN-01 | Tin cậy | Điện thoại báo nhắc lệch không quá 1 phút khi có quyền báo thức chính xác, kể cả khi mất mạng; không có quyền thì vẫn báo, có thể trễ hơn |
| PN-02 | Tin cậy | Khởi động lại máy chủ không làm mất hoặc tạo trùng các sự kiện lịch đang chờ đồng bộ |
| PN-03 | Tin cậy | Sao lưu cơ sở dữ liệu và kho tệp mỗi ngày, giữ 7 bản gần nhất; đã thử khôi phục ít nhất một lần |
| PN-04 | Hiệu năng | 95% yêu cầu API, trừ tải tệp, được máy chủ xử lý trong 500 ms với 100 người dùng đồng thời |
| PN-05 | Hiệu năng | Mở ứng dụng đến khi thấy màn hình Hôm nay trong 3 giây với mạng 4G, trên máy Android tầm trung |
| PN-06 | Kết nối | Mất mạng không làm ứng dụng treo hoặc thoát; yêu cầu quá 15 giây thì báo lỗi và cho thử lại |
| PN-07 | Bảo mật | Chỉ dùng HTTPS. Mật khẩu được băm bằng thuật toán chuyên cho mật khẩu như Argon2id hoặc bcrypt |
| PN-08 | Bảo mật | Mã truy cập sống 15 phút, mã làm mới sống 30 ngày và thu hồi được; ứng dụng cất chúng trong vùng lưu trữ bảo mật |
| PN-09 | Bảo mật | Mọi API kiểm tra chủ sở hữu dữ liệu. Tệp chỉ tải được qua liên kết có thời hạn do máy chủ cấp |
| PN-10 | Bảo mật | Khóa bí mật của máy chủ không nằm trong ứng dụng hoặc kho mã nguồn; quyền truy cập Google được mã hóa khi lưu; đăng xuất thì xóa dữ liệu đệm và nhắc trên máy |
| PN-11 | Dễ dùng | Thêm một bài tập chỉ có trường bắt buộc mất không quá 30 giây |
| PN-12 | Dễ dùng | Giao diện tiếng Việt; vùng chạm tối thiểu 48 × 48 dp; không chỉ dùng màu để truyền đạt trạng thái |
| PN-13 | Tương thích | Android 8.0 (API 26) trở lên, màn hình từ 5 inch |
| PN-14 | Bảo trì | Máy chủ tách lớp API, nghiệp vụ và truy cập dữ liệu; có tài liệu OpenAPI; có kiểm thử tự động cho QT-04, QT-08, QT-14, QT-23, QT-24, QT-27, QT-32, QT-39 |
| PN-15 | Vận hành | Máy chủ có đường dẫn kiểm tra tình trạng và nhật ký lỗi; nhật ký không chứa mật khẩu, mã truy cập hay nội dung ghi chú |

### 8.1. Ràng buộc của nhắc trên máy với Android

- **Quyền thông báo:** từ Android 13, ứng dụng phải xin quyền lúc chạy; chưa được cấp thì không hiện được thông báo ([Firebase](https://firebase.google.com/docs/cloud-messaging/android/client)).
- **Báo thức chính xác:** trên Android 14, quyền SCHEDULE\_EXACT\_ALARM bị từ chối mặc định với phần lớn ứng dụng mới cài. Ứng dụng lịch hoặc báo thức có thể dùng USE\_EXACT\_ALARM, được cấp lúc cài đặt ([Android](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms)). Nhóm cần chọn một trong hai.
- **Khởi động lại máy:** expo-notifications tự đặt lại các nhắc sau khi máy khởi động. Vẫn cần thử trên máy thật.
- **Chỉ có nhắc trong 14 ngày:** quá 14 ngày không mở ứng dụng khi có mạng thì máy hết nhắc. Ứng dụng đặt thêm một nhắc ở ngày thứ 13, mời sinh viên mở lại.
- **Tiết kiệm pin của hãng:** một số máy hạn chế ứng dụng nền. Cần thử trên máy thật, không chỉ máy ảo.
- **Nếu dùng Firebase Cloud Messaging:** chỉ dùng tin ngầm để máy khác tải lại danh sách nhắc, không dùng để hiện nhắc. Như vậy sinh viên không bị báo hai lần.

### 8.2. Ràng buộc của Google Calendar

- **Chế độ thử nghiệm:** dự án Google ở trạng thái Testing chỉ cho tối đa [100 người dùng thử](https://support.google.com/cloud/answer/15549945?hl=en), và quyền đã cấp [hết hạn sau 7 ngày](https://support.google.com/cloud/answer/10311615?hl=hr). Nhóm phải thêm tài khoản giảng viên vào danh sách thử, và cấp lại quyền ngay trước buổi trình bày.
- **Mã sự kiện tự sinh:** Google cho tự đặt mã khi tạo sự kiện, giúp [tránh tạo trùng khi lỗi giữa chừng](https://developers.google.com/calendar/api/guides/create-events?authuser=5). Mã chỉ gồm chữ thường a–v và chữ số, [dài 5 đến 1024 ký tự](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert?hl=id), nên một UUID viết thường và bỏ dấu gạch là hợp lệ.
- **Quyền tối thiểu:** chỉ xin quyền calendar.events, không xin quyền quản lý toàn bộ lịch.

## 9. Kế hoạch bản nộp 12/12/2026

Bản nộp có đủ bốn nhóm chức năng của đề tài, thêm Pomodoro và mốc quà, do 5 người làm trong bốn ngày từ thứ Ba đến thứ Sáu. Các mục 3 đến 8 mô tả sản phẩm đầy đủ. Chỗ nào khác với mục 9 thì bản nộp theo mục 9.

### 9.1. Phạm vi bản nộp

| Phần | Làm trong bản nộp | Để sau |
| --- | --- | --- |
| Tài khoản | Đăng ký và đăng nhập bằng email, đăng xuất; mã truy cập sống 7 ngày | Đăng nhập Google, làm mới phiên, quên mật khẩu, xác thực email |
| Môn học, thời khóa biểu | Môn học; lịch lặp hằng tuần có ngày bắt đầu và kết thúc; xem theo ngày và tuần | Học kỳ, ngoại lệ, cảnh báo trùng giờ, lưu trữ môn |
| Công việc, bài tập | Thêm, sửa, xóa; ngày dự định, hạn chót, môn học; xem theo ngày, lọc theo trạng thái | Việc con, phân loại, hoàn tác khi xóa |
| Tiến độ | Phần trăm tự chọn, đánh dấu hoàn thành; thanh tiến độ theo môn | Thống kê học kỳ, biểu đồ tuần |
| Nhắc nhở | Nhắc trên máy trước hạn chót 1 ngày và 2 giờ, trước giờ học 30 phút; chạy cả khi mất mạng | Tự chỉnh mốc, giờ yên lặng, nút trên thông báo, Firebase Cloud Messaging |
| Ghi chú, tài liệu | Ghi chú văn bản; tải lên, mở và xóa tệp tối đa 10 MB | Định dạng chữ, chụp ảnh, giới hạn dung lượng tài khoản |
| Pomodoro, mốc quà | Thời lượng, điểm mỗi phiên, tổng điểm, mốc quà, Đã tự thưởng | Cộng điểm khi hoàn thành công việc |
| Đồng bộ | Dữ liệu nằm trên máy chủ; kéo để làm mới; xem lại danh sách đã tải khi mất mạng | Phiên bản bản ghi, xóa mềm, sửa khi mất mạng |
| Google Calendar, widget, tìm kiếm | Không làm | Toàn bộ |

Bản nộp chỉ cần 9 bảng: TaiKhoan, MonHoc, LichHoc, CongViec, GhiChu, TaiLieu, PhienPomodoro, MocQua, CaiDat. MonHoc gắn thẳng với TaiKhoan. CaiDat chỉ giữ thời lượng tập trung và điểm mỗi phiên. Tổng điểm là tổng cột diem của PhienPomodoro.

Nếu tối thứ Năm còn thiếu, nhóm cắt theo thứ tự: mốc quà, Pomodoro, rồi thay tải tệp bằng lưu liên kết. Không cắt đăng nhập, công việc, thời khóa biểu và nhắc khi mất mạng.

### 9.2. Phân công đề xuất

Mỗi người làm trọn một phần, từ API đến màn hình, để ít phải chờ nhau. So với bảng phân công ban đầu có ba thay đổi:

- Nguyen Nguyen làm môn học và thời khóa biểu thay cho Google Calendar.
- Long Nguyen làm khung ứng dụng và nhắc trên máy thay cho mốc quà.
- Tinh Dang nhận thêm mốc quà, vì gắn liền với điểm.

Trong lúc chờ đăng nhập, mọi API dùng một UserId cố định ở môi trường phát triển.

| Phụ trách | Máy chủ | Ứng dụng | Phải xong |
| --- | --- | --- | --- |
| Thai Dong | Cơ sở dữ liệu, đăng ký, đăng nhập, triển khai; sau đó ghi chú, tài liệu | Đăng nhập, Đăng ký; thẻ Ghi chú, thẻ Tài liệu | Đăng nhập: 18:00 thứ Ba. Còn lại: 22:00 thứ Năm |
| Son Tran | Công việc, tiến độ theo môn, danh sách nhắc | Hôm nay, danh sách công việc, thêm và sửa công việc | API công việc: 12:00 thứ Tư. Màn hình: 22:00 thứ Tư. Danh sách nhắc: 12:00 thứ Năm |
| Nguyen Nguyen | Môn học, lịch học, tính buổi học theo ngày | Danh sách và chi tiết môn học, thời khóa biểu | API: 12:00 thứ Tư. Màn hình: 22:00 thứ Năm |
| Tinh Dang | Phiên Pomodoro, điểm, mốc quà | Tập trung, Mốc quà | Pomodoro: 22:00 thứ Tư. Mốc quà: 22:00 thứ Năm |
| Long Nguyen | Tổng hợp OpenAPI, nghiệm thu tích hợp | Khung React Native, điều hướng, gọi API, nhắc trên máy, đóng gói APK | Khung và APK đầu: 22:00 thứ Ba. Nhắc: 22:00 thứ Năm. APK cuối: 22:00 thứ Sáu |

### 9.3. Tính năng sau bản nộp

Sau bản nộp, nhóm làm cột Để sau ở mục 9.1 trước, rồi mới đến các tính năng dưới đây.

| Tính năng | Mô tả | Độ khó | Cần thêm |
| --- | --- | --- | --- |
| Cộng điểm khi hoàn thành công việc | BE-16 trong bảng phân công (PM-06, QT-42) | Thấp | Công việc và Điểm đã xong |
| Gợi ý việc nên làm | Xếp hạng công việc theo hạn chót, ưu tiên và phần việc còn lại | Thấp | Công thức tính điểm, một API |
| Cập nhật nhắc ngay trên nhiều máy | Dùng Firebase Cloud Messaging (TB-11) | Trung bình | Dự án Firebase, lưu mã thiết bị |
| Điểm môn và GPA | Nhập điểm thành phần, tính điểm môn và GPA | Trung bình | Quy chế điểm của trường |
| Nhập thời khóa biểu từ tệp | Máy chủ đọc tệp lịch .ics hoặc Excel để tạo môn và lịch hàng loạt | Trung bình | Mẫu tệp thực tế của trường |
| Trợ lý AI | Tóm tắt tài liệu, chia nhỏ công việc, hỏi đáp theo ghi chú | Cao | Dịch vụ AI gọi từ máy chủ, chi phí, đồng ý gửi dữ liệu |
| Sửa khi mất mạng | Thêm, sửa, xóa không cần mạng rồi đồng bộ sau | Cao | Hàng đợi thay đổi trên máy, xử lý xung đột |

### 9.4. Lịch từng ngày

Mỗi mốc phải chạy được trên điện thoại thật, nối với máy chủ đã triển khai. Hạn nội bộ là 22:00 thứ Sáu; thứ Bảy chỉ để dự phòng và nộp.

| Mốc | Phải có | Cách kiểm tra |
| --- | --- | --- |
| Tối thứ Hai 07/12 | Cả nhóm đồng ý phạm vi và phân công; có kho mã chung | Mọi người tải mã về và chạy được khung |
| 22:00 thứ Ba 08/12 | Máy chủ đã triển khai, đăng nhập chạy, APK đầu tiên | Đăng nhập từ APK trên máy thật; một nhắc thử vẫn hiện khi bật chế độ máy bay |
| 22:00 thứ Tư 09/12 | API và màn hình công việc; API môn học, lịch học; Pomodoro | Thêm công việc trên máy này, làm mới thì thấy trên máy khác |
| 22:00 thứ Năm 10/12 | Đủ mọi chức năng của bản nộp | Chạy hết kịch bản ở mục 10; quyết định cắt nếu còn thiếu |
| 12:00 thứ Sáu 11/12 | Ngừng thêm tính năng, chỉ sửa lỗi | Không còn lỗi làm thoát ứng dụng |
| 22:00 thứ Sáu 11/12 | APK cuối, dữ liệu mẫu, video quay sẵn, báo cáo | Cài APK trên một máy chưa từng cài |
| Thứ Bảy 12/12 | Dự phòng và nộp | Đã nhận xác nhận nộp bài |

Ba chỗ dễ mất giờ, nên thử ngay trong thứ Ba:

- **Địa chỉ máy chủ:** bản APK phát hành mặc định chặn địa chỉ http. Cần HTTPS, hoặc khai báo cho phép http trong cấu hình Android.
- **Đóng gói:** EAS Build mặc định tạo tệp .aab, không cài trực tiếp được. Phải đặt buildType là [apk](https://docs.expo.dev/build-reference/apk/).
- **Nhắc đúng giờ:** nhắc trên máy thử được trong [Expo Go](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/), nhưng báo đúng giờ từ Android 12 cần thêm [quyền SCHEDULE\_EXACT\_ALARM](https://docs.expo.dev/versions/v56.0.0/sdk/notifications). Vì vậy phải thử lại bằng APK.

## 10. Tiêu chí nghiệm thu

Bản nộp 12/12 đạt khi qua NT-05 đến NT-11, NT-15, NT-17, NT-19, NT-21, NT-26 và NT-27. Sản phẩm đầy đủ đạt khi mọi yêu cầu Bắt buộc ở mục 3 hoạt động và mọi kịch bản dưới đây cho đúng kết quả.

| Mã | Kịch bản | Kết quả mong đợi | Kiểm tra |
| --- | --- | --- | --- |
| NT-01 | Môn A học thứ Hai 07:00–09:30. Thêm môn B thứ Hai 09:00–11:00 | Cảnh báo trùng với môn A, vẫn cho lưu | QT-04 |
| NT-02 | Như trên, nhưng môn B học 09:30–11:00 | Lưu ngay, không cảnh báo | QT-04 |
| NT-03 | Báo nghỉ buổi thứ Hai tuần này (áp dụng khi đã làm LH-08) | Tuần này báo nghỉ và không nhắc; tuần sau vẫn bình thường | QT-05 |
| NT-04 | Công việc có 3 việc con, đánh dấu xong 2 | Tiến độ 67%, trạng thái Đang làm | QT-06, QT-08 |
| NT-05 | Tạo công việc còn 5 giờ đến hạn với mốc mặc định | Chỉ nhận một thông báo, trước hạn 2 giờ | QT-13, QT-14 |
| NT-06 | Đặt nhắc, đóng ứng dụng, tắt mạng, chờ đến giờ | Thông báo vẫn đến; chạm vào mở đúng mục từ dữ liệu đã tải | TB-04, TB-05 |
| NT-07 | Đặt nhắc, tắt mạng, khởi động lại điện thoại trước giờ | Thông báo vẫn đến | TB-04 |
| NT-08 | Dời hạn chót từ ngày mai sang tuần sau | Không nhận nhắc theo hạn cũ, nhận nhắc theo hạn mới | CV-06, QT-15 |
| NT-09 | Hoàn thành công việc trước mốc nhắc | Không nhận thông báo của công việc đó | QT-15 |
| NT-10 | Hạn chót trôi qua khi công việc đang ở 50% | Công việc vào nhóm Quá hạn, vẫn là Đang làm | QT-07 |
| NT-11 | Thêm tệp PDF vào môn rồi xóa tệp gốc trên máy | Vẫn mở được từ ứng dụng | QT-17 |
| NT-12 | Đang soạn ghi chú thì buộc dừng ứng dụng | Mở lại vẫn còn nội dung đã nhập | GC-02 |
| NT-13 | Xóa môn có bài tập và tài liệu | Hộp thoại nêu đúng số lượng; sau khi xác nhận, môn và dữ liệu biến mất khỏi ứng dụng | MON-06, QT-18 |
| NT-14 | Từ chối quyền thông báo rồi thêm công việc | Công việc vẫn được lưu, có cảnh báo và nút mở cài đặt | TB-07 |
| NT-15 | Đăng nhập cùng tài khoản trên máy thứ hai, rồi sửa một công việc ở máy thứ nhất | Máy thứ hai thấy đủ dữ liệu và thấy thay đổi sau khi làm mới | DB-02, DB-03 |
| NT-16 | Hai máy cùng mở một công việc để sửa; máy A lưu trước, máy B lưu sau | Máy B được báo đã có bản mới; nội dung của máy A không bị ghi đè | DB-05, QT-24 |
| NT-17 | Dùng phiên của tài khoản A gọi API đọc công việc của tài khoản B | Máy chủ trả 404, không lộ dữ liệu | QT-23, PN-09 |
| NT-18 | Tắt mạng khi đang nhập công việc, chọn Lưu, bật mạng rồi chọn Thử lại | Báo mất mạng, giữ nội dung; sau đó chỉ có một công việc được tạo | DB-04, QT-25 |
| NT-19 | Đăng xuất trên một máy trước giờ nhắc | Máy đó không báo; máy còn đăng nhập vẫn báo | ND-05 |
| NT-20 | Khởi tạo máy chủ mới từ migration, đăng nhập bằng email rồi bằng Google | Cả hai cách đều vào được; API xác định đúng tài khoản đang gọi | ND-03, ND-09 |
| NT-21 | Tối hôm nay thêm công việc có ngày dự định là ngày mai | Có trong danh sách ngày mai, không có trong danh sách hôm nay | CV-08, QT-27 |
| NT-22 | Hôm nay có 3 việc, hoàn thành 1 | Widget hiện đúng 2 việc còn lại | WG-01 |
| NT-23 | Đổi giờ hạn chót của công việc đã đồng bộ | Đúng sự kiện cũ đổi giờ, không có sự kiện thứ hai | GL-03 |
| NT-24 | Bỏ giờ hạn chót, hoặc xóa công việc | Sự kiện tương ứng bị xóa khỏi Google Calendar | GL-04 |
| NT-25 | Google lỗi sau khi đã tạo sự kiện, hoặc máy chủ khởi động lại giữa chừng | Sau khi thử lại vẫn chỉ có một sự kiện | GL-05, QT-32, PN-02 |
| NT-26 | Đặt 5 điểm mỗi phiên, hoàn thành một phiên, gửi lại cùng mã phiên | Tổng điểm chỉ tăng 5 | PM-03, QT-39 |
| NT-27 | Có mốc 50 và mốc 100; đạt 50 điểm rồi xác nhận tự thưởng hai lần | Mốc 50 chỉ ghi nhận một lần; tổng vẫn là 50 và còn thiếu 50 tới mốc 100 | QT-40, QT-41 |
