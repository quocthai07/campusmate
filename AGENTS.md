# CampusMate — hướng dẫn cho AI và thành viên mới

Đọc [quy tắc triển khai](docs/rules/implementation_rules.md), sau đó [phạm vi bản nộp §9.1](docs/rules/spec_requirements.md). Bản sao trong `docs/rules` giúp người clone repo không phụ thuộc thư mục `QuyTac` bên ngoài; khi thay đổi yêu cầu, cập nhật nguồn và bản sao cùng nhau.

## Làm frontend

- Đọc [mobile/AGENTS.md](mobile/AGENTS.md) và [FRONTEND_GUIDE.md](docs/FRONTEND_GUIDE.md) trước khi sửa.
- UI hiện dùng Blue Study, Expo SDK 58, Expo Router và Inter. Nguồn token duy nhất là `mobile/src/theme/tokens.json`; script trong [docs/design](docs/design/README.md) đọc trực tiếp file này để tạo SVG. Không tạo bản sao token hoặc thêm bước đồng bộ.
- Dùng `useTheme`, các token và component trong `mobile/src/components/ui`; không tạo bảng màu hoặc API client riêng cho từng màn hình.
- Chia theo sáu module trong `features`: auth, subjects, tasks, reminders, materials, focus. Mọi HTTP đi qua `src/api`.
- Kiểm tra endpoint và contract trong backend thật. Mobile đã nối Identity, Subjects, Tasks, Focus và Reminders. Backend có API Materials, giao diện Materials vẫn ở chế độ xem mẫu. Dữ liệu mẫu phải được ghi nhãn và chỉ đọc, với phản hồi giao diện khớp kết quả thực tế.
- Giữ các chức năng Subjects đã có: CRUD, lịch theo giờ/tiết, VLE, nhân bản, lịch một buổi, xác nhận tác động khi xóa, lưới ngày/tuần.
- Chạy `npm run typecheck`, `npm run lint`, `npm test` trong `mobile` trước khi bàn giao. Kiểm tra giao diện, trạng thái mất mạng và nội dung biểu mẫu khi lỗi.

## Backend và làm việc nhóm

- Đọc [backend/README.md](backend/README.md). Không sửa contract, migration, phần dùng chung hoặc module của người khác như tác dụng phụ của việc sửa giao diện.
- Không đẩy thẳng lên `main`; nhánh có dạng `module/viec`, pull request cần người khác review theo R-42–R-45.
- Không đưa token, khóa ký hoặc chuỗi kết nối vào Git. Không ghi chúng vào log hoặc ảnh kiểm tra.
