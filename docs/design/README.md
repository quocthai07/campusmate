# CampusMate — Bộ thiết kế Blue Study

Bộ thiết kế dùng xanh dương làm màu thương hiệu và amber cho điểm/mốc quà. Xem [quy tắc thiết kế](DESIGN_RULES.md) để dùng màu, bố cục và trạng thái UI; xem [hướng dẫn frontend](../FRONTEND_GUIDE.md) để nối vào ứng dụng.

## Tài nguyên

Có **9 màn hình mẫu** và **3 board**, tổng cộng **12 SVG tĩnh**:

| File | Nội dung |
| --- | --- |
| `campusmate-overview.svg` | Tổng quan toàn bộ màn hình |
| `screens/01-hom-nay.svg` | Hôm nay sáng |
| `screens/02-lich.svg` | Thời khóa biểu |
| `screens/03-cong-viec.svg` | Danh sách công việc |
| `screens/04-mon-hoc.svg` | Danh sách môn học |
| `screens/05-tap-trung.svg` | Pomodoro, điểm và mốc quà |
| `screens/06-them-cong-viec.svg` | Biểu mẫu thêm công việc |
| `screens/07-hom-nay-dark.svg` | Hôm nay tối |
| `screens/08-chi-tiet-mon.svg` | Chi tiết môn học |
| `screens/09-dang-nhap.svg` | Đăng nhập email |
| `component-library.svg` | Thành phần giao diện |
| `ui-states.svg` | Trạng thái dữ liệu và điều khiển |
| `text-manifest.json` | Nội dung chữ để đối chiếu khi nhập Figma |
| `validation-report.json` | Kết quả kiểm tra SVG và tương phản |
| `previews/` | PNG render từ SVG để xem nhanh |
| `scripts/` | Tạo SVG, kiểm tra và render PNG |

Nguồn token duy nhất là [mobile/src/theme/tokens.json](../../mobile/src/theme/tokens.json). Các script đọc trực tiếp file này; không lưu thêm JSON hoặc TypeScript chứa cùng dữ liệu ở bộ thiết kế.

## Nhập vào Figma

1. Kéo `campusmate-overview.svg` vào Figma Design để xem tổng quan, hoặc kéo từng SVG trong `screens/`.
2. Dùng **Frame selection** cho nhóm màn hình; kiểm tra viewport theo `referenceViewport` trong token.
3. Dựng **Auto layout** cho header, thẻ, danh sách, form và thanh tab theo spacing/padding của token.
4. Tạo **Variables** cho màu light/dark, khoảng cách, bo góc, kích thước; tạo **Text styles** theo typography và bind layer.
5. Dùng `component-library.svg` làm mẫu component/variant; đối chiếu `ui-states.svg`.

SVG không tự tạo component Figma, Auto layout, Variables hoặc prototype. Chữ có thể bị outline hoặc đổi font khi import; kiểm tra tiếng Việt, xuống dòng và dùng [text-manifest.json](text-manifest.json) để tạo lại text layer khi cần. Font chính là Inter; Segoe UI chỉ là fallback của preview.

## Tạo lại thiết kế khi đổi token

Chạy từ thư mục gốc repository:

```powershell
python docs/design/scripts/build-screens.py
python docs/design/scripts/build-components.py
python docs/design/scripts/validate.py
node docs/design/scripts/render.cjs
```

Cần Python 3 với Pillow cho màn hình, Node.js với `sharp` cho render. Script dùng đường dẫn theo vị trí file nên cũng chạy được từ thư mục khác.

Sau khi đổi token, tạo lại SVG/PNG và kiểm tra giao diện mobile theo [hướng dẫn frontend](../FRONTEND_GUIDE.md). Báo cáo validator chỉ đánh giá SVG/XML và các cặp màu đã khai báo; không thay cho kiểm tra import Figma hay nghiệm thu ứng dụng. Kết quả kiểm tra được ghi tại [VERIFICATION.md](../VERIFICATION.md).
