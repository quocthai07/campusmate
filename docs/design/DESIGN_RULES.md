# CampusMate — Quy tắc thiết kế giao diện

## Nguồn tham chiếu

- [Đặc tả yêu cầu](../rules/spec_requirements.md), ưu tiên phạm vi bản nộp **§9.1**.
- [Quy tắc triển khai](../rules/implementation_rules.md), dùng mã R/QT khi review.
- [Token chung](../../mobile/src/theme/tokens.json) là nguồn duy nhất cho màu, font, spacing, radius, kích thước và chuyển động.
- [Hướng dẫn frontend](../FRONTEND_GUIDE.md) quy định API, dữ liệu, offline, đăng nhập, ngày giờ và Focus.

Phong cách Blue Study là quyết định thiết kế của nhóm. Tài liệu này mô tả cách thể hiện giao diện; các quy tắc nghiệp vụ được tra ở nguồn trên.

## Màu và nhận diện

- Dùng tên token semantic, không viết mã hex vào màn hình. Lấy bộ light/dark theo theme đang chọn.
- `primary` cho hành động chính và tab đang chọn; `primaryPressed` cho trạng thái nhấn; `primarySubtle` cho nền nhấn nhẹ; `onPrimary` cho chữ/icon trên primary.
- `background`, `surface`, `surfaceSecondary` phân tầng nền; `text`, `textSecondary`, `textMuted` phân tầng nội dung.
- `border` dùng để chia vùng; `controlBorder` nhận diện ô nhập; `focusRing` làm nổi điều khiển đang focus.
- `accent` và `accentSurface` nhấn điểm/mốc quà. Dùng `onAccent` trên nền vàng `accent`, `accentText` trên `accentSurface`.
- Xanh lá dùng cho `success`; `warning`, `error`, `info` biểu thị trạng thái tương ứng. Kèm chữ/icon, không chỉ dựa vào màu.
- Màu môn học là dữ liệu nhận diện, không phải màu trạng thái. Dùng ở chấm, dải cạnh hoặc ô môn và luôn kèm tên môn. Dark mode vẫn dùng token `text` cho nội dung chính.

Giá trị cụ thể nằm trong token để tránh bảng màu trong tài liệu bị lệch với code. Kiểm tra tương phản bằng `scripts/validate.py`, rồi xem từng trạng thái thật trên cả hai theme.

## Chữ và bố cục

- Dùng `typography` trong token và các style chung của mobile. Inter là font ứng dụng; kiểm tra đầy đủ dấu tiếng Việt. Không thu nhỏ nhãn dài chỉ để ép vào một dòng.
- Viewport trong `referenceViewport` là mẫu tham chiếu; bố cục phải thích ứng màn hình nhỏ, xoay ngang và cỡ chữ hệ thống.
- Dùng `spacing`, `radius`, `size` cho padding/gap, bo góc, chiều cao điều khiển và icon. Giữ phân cấp rõ giữa tiêu đề màn hình, vùng nội dung và metadata.
- Vùng chạm tuân PN-12; đặt safe area theo thiết bị, chừa chỗ cho thanh tab và bàn phím để nút lưu không bị che.
- Chuyển động lấy từ `motion`; khi bật giảm chuyển động thì áp dụng `reducedMotion`.
- Tái sử dụng `mobile/src/components/ui/app-ui.tsx` và `app-icon.tsx`, lấy theme qua `useTheme`.

## Điều hướng và nội dung

Giữ năm tab theo thứ tự trong `navigation` của token: **Hôm nay · Lịch · Công việc · Môn học · Tập trung**. Nhãn và vị trí ổn định, có icon kèm chữ.

- **Hôm nay:** ưu tiên buổi sắp học, việc trong ngày, quá hạn và sắp đến hạn.
- **Lịch:** hỗ trợ ngày/tuần, giờ học và tên môn rõ ràng; màu môn chỉ là phụ trợ.
- **Công việc:** bộ lọc dễ nhận biết; ngày dự định và hạn chót có nhãn riêng.
- **Môn học:** thông tin môn và tiến độ từ API; chi tiết có Lịch học, Bài tập, Tài liệu, Ghi chú theo đặc tả.
- **Tập trung:** đồng hồ là nội dung chính; điểm, cài đặt và mốc quà là các vùng tiếp theo.
- **Biểu mẫu:** mỗi ô có nhãn; lỗi gần ô sai; thao tác gửi có trạng thái chờ và giữ nội dung khi lỗi.

Phần chưa có API dùng thông báo chưa hỗ trợ hoặc dữ liệu mẫu có nhãn, chỉ đọc. Không vẽ trạng thái thành công cho thao tác chưa được máy chủ xác nhận; trạng thái tích hợp nằm trong hướng dẫn frontend.

## Trạng thái giao diện

Đối chiếu `ui-states.svg` và R-38–R-39:

| Trạng thái | Cách thể hiện |
| --- | --- |
| Đang tải | Skeleton phù hợp bố cục hoặc chỉ báo tải có nhãn |
| Có dữ liệu | Nội dung, metadata và trạng thái từ máy chủ |
| Trống | Phân biệt chưa có dữ liệu với bộ lọc không có kết quả; gợi ý hành động phù hợp |
| Lỗi | Giữ vùng nội dung có ích, giải thích lỗi và cho **Thử lại** |
| Offline | Banner chỉ đọc cùng thời điểm cache gốc; khóa thao tác ghi |

Luồng lưu, cache, nhắc và xử lý điểm tuân [quy ước hành vi trong hướng dẫn frontend](../FRONTEND_GUIDE.md#5-quy-ước-hành-vi-bắt-buộc).

## Bàn giao

Kiểm tra đúng token, chữ không mất dấu/cắt nội dung, trạng thái có chữ/icon, vùng chạm và bàn phím phù hợp. Xem cả theme sáng/tối và màn hình nhỏ. Cách tạo lại SVG, nhập Figma nằm trong [README thiết kế](README.md); kết quả kiểm tra ghi tại [báo cáo chung](../VERIFICATION.md).
