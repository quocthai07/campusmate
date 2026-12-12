# CampusMate — Mobile

Ứng dụng React Native, Expo SDK 58, TypeScript và Expo Router, dùng giao diện **Blue Study**.

- [Chạy trên Android, cấu hình API và xem demo](../docs/FRONTEND_GUIDE.md#2-chạy-sau-khi-clone).
- [Cấu trúc module, quy tắc API/theme và quy trình phát triển](../docs/FRONTEND_GUIDE.md).
- [Bộ SVG và cách đưa vào Figma](../docs/design/README.md), [quy tắc thiết kế](../docs/design/DESIGN_RULES.md).
- [Kết quả kiểm tra và phần cần nghiệm thu](../docs/VERIFICATION.md).
- AI đọc [AGENTS.md ở gốc](../AGENTS.md) và [mobile/AGENTS.md](AGENTS.md) trước khi sửa.

Route nằm trong `src/app/`, chức năng trong `src/features/`, HTTP trong `src/api/`, thành phần giao diện chung trong `src/components/ui/`. [src/theme/tokens.json](src/theme/tokens.json) là nguồn token duy nhất cho ứng dụng và bộ thiết kế; màn hình dùng theme qua `src/constants/theme.ts` và `useTheme`.
