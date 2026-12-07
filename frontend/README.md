# Đồ án cuối kỳ — CuoiKy

Ứng dụng di động dùng React Native, Expo SDK 58, TypeScript và Expo Router. Hai màn hình Home/Explore của template được giữ lại để bạn bắt đầu phát triển đồ án.

## Chạy dự án

Mở Terminal trong thư mục `CuoiKy`. Khi tải dự án sang máy mới, cài thư viện trước:

```powershell
npm install
```

Chạy trên máy ảo Android:

1. Mở Android Studio → Device Manager → khởi động máy ảo và đợi vào màn hình chính.
2. Chạy:

   ```powershell
   npm run android
   ```

Để chạy trên điện thoại bằng Expo Go, dùng `npm start` rồi quét mã QR. Máy tính và điện thoại nên kết nối cùng Wi-Fi.

| Lệnh | Công dụng |
| --- | --- |
| `npm start` | Mở Expo dev server |
| `npm run android` | Mở ứng dụng trên máy ảo hoặc thiết bị Android đã kết nối |
| `npm run web` | Chạy bản web |
| `npm run typecheck` | Kiểm tra lỗi TypeScript |
| `npm run lint` | Kiểm tra quy tắc code |

## Cấu trúc thư mục

```text
CuoiKy/
├── assets/                       # Ảnh, icon và tài nguyên tĩnh
├── src/
│   ├── app/                      # Route của Expo Router
│   │   ├── _layout.tsx           # Bố cục điều hướng và theme
│   │   ├── index.tsx             # Route / → HomeScreen
│   │   └── explore.tsx           # Route /explore → ExploreScreen
│   ├── screens/                  # Giao diện và logic theo màn hình
│   │   ├── home/home-screen.tsx
│   │   └── explore/explore-screen.tsx
│   ├── navigation/               # Cấu hình thanh tab theo nền tảng
│   │   ├── app-tabs.tsx           # Android/iOS
│   │   └── app-tabs.web.tsx       # Web
│   ├── components/               # Component dùng lại
│   │   └── ui/                   # Thành phần giao diện nhỏ
│   ├── constants/                # Màu sắc, khoảng cách, cấu hình chung
│   ├── hooks/                    # Hook React dùng lại
│   ├── data/                     # Dữ liệu mẫu của đồ án
│   ├── services/                 # Hàm gọi API khi cần
│   ├── types/                    # Kiểu dữ liệu TypeScript
│   ├── utils/                    # Hàm tiện ích
│   └── global.css                # Kiểu dùng cho nền tảng web
├── app.json                      # Tên, icon và cấu hình ứng dụng
├── package.json                  # Thư viện và lệnh chạy
└── tsconfig.json                 # Cấu hình TypeScript và alias
```

Các thư mục `data`, `services`, `types`, `utils` đã được chuẩn bị để thêm code khi có chức năng cụ thể.

## Bắt đầu sửa giao diện

- Trang chủ: sửa `src/screens/home/home-screen.tsx`.
- Trang Explore: sửa `src/screens/explore/explore-screen.tsx`.
- Thanh tab: sửa `src/navigation/app-tabs.tsx`; bản web dùng `app-tabs.web.tsx`.
- Màu sắc và khoảng cách: sửa `src/constants/theme.ts`.

Giữ file trong `src/app` gọn: chỉ khai báo route, layout hoặc nối route với màn hình. Component, dữ liệu và hàm tiện ích đặt trong các thư mục tương ứng bên ngoài `app`.

## Thêm một màn hình

Ví dụ cách nối route với màn hình đăng nhập:

1. Tạo `src/screens/auth/login-screen.tsx`, xuất mặc định component `LoginScreen`.
2. Tạo `src/app/login.tsx` với nội dung:

   ```tsx
   export { default } from '@/screens/auth/login-screen';
   ```

3. Cập nhật layout và cấu hình điều hướng cho luồng mới. Nếu đăng nhập nằm ngoài thanh tab, tổ chức nhóm route `(tabs)` và root layout trước khi sử dụng; cấu hình tab hiện tại nằm trong `src/navigation`.

Alias đã có sẵn:

```tsx
import { ThemedText } from '@/components/themed-text';
// @/* trỏ đến src/*

const logo = require('@/assets/images/icon.png');
// @/assets/* trỏ đến assets/* ở thư mục gốc
```

Trước khi hoàn thành một thay đổi, chạy `npm run typecheck` và `npm run lint`.
