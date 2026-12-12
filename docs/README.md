# CampusMate — Tài liệu chung

Bắt đầu từ trang này để tìm tài liệu phát triển, thiết kế và kiểm tra. Tài liệu cùng SVG nằm trong `docs/`.

| Cần làm | Đọc |
| --- | --- |
| Chạy mobile, nối API, thêm tính năng và giao việc cho AI | [Hướng dẫn frontend](FRONTEND_GUIDE.md) |
| Thiết lập database/JWT và chạy API | [Hướng dẫn backend](../backend/README.md) |
| Xem/import SVG vào Figma, tạo lại tài nguyên | [Bộ thiết kế](design/README.md) |
| Dùng theme, bố cục và trạng thái giao diện | [Quy tắc thiết kế](design/DESIGN_RULES.md) |
| Tra yêu cầu nghiệp vụ và phạm vi §9.1 | [Đặc tả](rules/spec_requirements.md) |
| Tra quy tắc triển khai theo mã R | [Quy tắc triển khai](rules/implementation_rules.md) |
| Xem kết quả kiểm tra và phần chưa nghiệm thu | [Báo cáo kiểm tra](VERIFICATION.md) |
| Cho AI bắt đầu làm việc | [AGENTS ở gốc](../AGENTS.md), rồi [AGENTS của mobile](../mobile/AGENTS.md) |

## Cấu trúc

```text
docs/
├── README.md
├── FRONTEND_GUIDE.md
├── VERIFICATION.md
├── rules/                  # Đặc tả và quy tắc nghiệp vụ
├── design/                 # SVG, quy tắc thị giác và script tạo thiết kế
│   ├── screens/
│   ├── previews/           # PNG render từ SVG
│   └── scripts/
└── previews/               # Ảnh chụp giao diện ứng dụng
```

## Nguồn duy nhất cho từng nội dung

- **Token:** [mobile/src/theme/tokens.json](../mobile/src/theme/tokens.json). Mobile và các script thiết kế đọc trực tiếp; không có bản sao token hoặc bước đồng bộ.
- **Cách làm frontend:** `FRONTEND_GUIDE.md`; README ở gốc và `mobile/` chỉ dẫn đến đây.
- **Quy ước thị giác:** `design/DESIGN_RULES.md`; giá trị màu/kích thước lấy từ token.
- **Kết quả kiểm tra:** `VERIFICATION.md`; không chép kết quả lịch sử vào các hướng dẫn.
- **Yêu cầu gốc:** hai file trong `rules/` được giữ nguyên văn từ `QuyTac/` của workspace để người clone repo có đủ tài liệu. Khi yêu cầu thay đổi, cập nhật cả nguồn và bản sao.

Ảnh trong `design/previews/` minh họa bản SVG; ảnh trong `previews/` ghi lại code ứng dụng đang chạy. Chúng không phải file trùng nhau.
