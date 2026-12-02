# Home Server Dashboard

Bảng điều khiển máy chủ gia đình nhẹ nhàng và trực quan, giúp theo dõi trạng thái hệ thống, tài nguyên và cảnh báo trực tiếp trên SoloHost.

## Tính năng chính

- `/health`: Xác nhận máy chủ đang hoạt động bình thường.
- `/api/metrics`: Cung cấp thông số sử dụng CPU, RAM, dung lượng đĩa và thời gian hoạt động (uptime) của môi trường ứng dụng.
- `/api/apps`: Hiển thị thông tin container an toàn, được thiết kế tách biệt và bảo mật.
- `/api/alerts`: Quản lý và hiển thị các cảnh báo hệ thống quan trọng.

Chạy ứng dụng bằng lệnh `npm start` (cổng mặc định là `8080`). Kiểm thử tự động bằng `npm test`.