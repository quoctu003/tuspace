# Tú Space — Dự án chính thức của Đỗ Quốc Tú

**Mở `TuSpace.sln` trong Visual Studio rồi nhấn nút xanh `▶ TuSpace` (`F5` hoặc `Ctrl+F5`) để chạy toàn bộ hệ thống tại `http://localhost:5188`.**

Toàn bộ dự án được hợp nhất sạch gọn trong **một Solution duy nhất** (`TuInbox/server/TuInbox.csproj`): Trang chủ Portfolio 3D Bốn mùa, Hồ sơ CV A4, Hệ thống Đăng ký / Đăng nhập, Không gian tiện ích cá nhân, Hộp thư đa kênh 1 chạm và Trợ lý AI thế hệ mới cùng vận hành trên một máy chủ .NET 10. Không còn bất kỳ chế độ hay dữ liệu demo nào.

---

## Phân quyền rõ ràng

- **Admin Chủ Website (`quoctu003`)**: Đăng nhập bình thường tại `/app.html?auth=login` bằng tài khoản `quoctu003` đã cấp để mở toàn bộ quyền quản trị **Tú Space** (`#admin` & `#profile`): thay ảnh đại diện 3D 1 chạm, chỉnh nội dung Trang chủ & CV, chọn hiệu ứng Bốn mùa 3D, gắn link Logo TikTok / Instagram / Facebook cuối trang và quản lý tài khoản người dùng.
- **Bạn bè & Khách hàng**: Đăng ký tài khoản mới tại `/app.html?auth=register` để sử dụng trọn bộ **Tiện ích cá nhân** (Kanban, Lịch hẹn, Ghi chú, Kho tài liệu, Sổ thu chi, Thói quen, Liên kết, Nhạc Lofi/Spotify/YouTube, Pomodoro, Trợ lý AI) và **Hộp thư đa kênh** trong không gian riêng tư hoàn toàn tách biệt, không thấy và không thể can thiệp cài đặt Trang chủ hay CV của bạn.

## Nâng cấp Model AI hàng ngày không cần sửa code

Trong mục **Cài đặt (`#settings`)**, cả bạn và người dùng có API Key riêng đều có thể bấm **`🔍 Dò Model mới nhất từ Google`** hoặc nhập trực tiếp mã model Gemini mới vừa ra mắt (`gemini-2.5-pro`, `gemini-3.5-flash`, ...) để nâng cấp tức thì theo sự phát triển hàng ngày của AI.

## Tài liệu chi tiết

- [**Cẩm nang Bảo mật & Đưa lên Web Chạy Thật 24/7 (VPS Docker, Render, Fly.io, Cloudflare)**](HUONG_DAN_DAY_LEN_WEB_THAT.md)
- [Kiến trúc & Sổ tay bảo trì mã nguồn](TuInbox/docs/KIEN_TRUC_DU_AN.md)
- [Danh mục đầy đủ tính năng & Kiểm thử](TuInbox/README.md)
- [Hướng dẫn kết nối các kênh mạng xã hội thật](TuInbox/docs/KET_NOI_KENH.md)
- [Triển khai tên miền, HTTPS & Máy chủ thực tế](TuInbox/deployment/README.md)
