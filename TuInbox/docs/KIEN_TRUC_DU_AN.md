# Kiến trúc & Sổ tay Bảo trì Dự án — Tú Space

Tài liệu này giúp bạn nắm trọn cấu trúc của **Tú Space** trong 2 phút để dễ dàng sửa chữa, mở rộng tính năng và nâng cấp AI lâu dài ngay trong **Visual Studio**.

---

## 1. Một Dự Án Duy Nhất (Single Unified Solution)

Toàn bộ hệ thống (Backend .NET 10 + Database SQLite + Giao diện 3D + Không gian làm việc) nằm gọn trong **1 Solution duy nhất**:

- **Điểm mở & chạy duy nhất**: `TuSpace.sln` ➔ Dự án `TuInbox/server/TuInbox.csproj` (hiển thị tên `TuSpace` trên nút xanh `▶ Run` của Visual Studio, chạy tại `http://localhost:5188`).
- **Tự động nhận bản mới nhất**: `TuInbox.csproj` ánh xạ trực tiếp thư mục `TuInbox/site/dist` làm `wwwroot` và `Program.cs` gắn header chống lưu đệm cũ (`no-cache` + `Clear-Site-Data` khi khởi động mới trong môi trường Development). Bất kỳ chỉnh sửa nào ở C#, HTML, CSS, JS đều có hiệu lực ngay khi nhấn **Run (`F5` / `Ctrl+F5`)**.
- **Không còn bất kỳ dữ liệu Demo nào**: Toàn bộ ứng dụng vận hành 100% trên cơ sở dữ liệu thật (`App_Data/inbox.db` & `App_Data/site-private.json`).

---

## 2. Phân Quyền Rõ Ràng: Admin Chủ Website vs Bạn Bè & Khách Hàng

Hệ thống phân tách chặt chẽ ở cả **tầng API máy chủ** (`site.IsOwner(userId)`) và **tầng giao diện**:

| Vai trò | Cách đăng nhập | Quyền hạn & Giao diện nhìn thấy |
| :--- | :--- | :--- |
| **Admin Chủ Website (`quoctu003`)** | Đăng nhập bình thường tại `/app.html?auth=login` bằng `quoctu003` và mật khẩu riêng đã cấp | Toàn quyền sử dụng mọi tiện ích + mở khóa nhóm **QUẢN TRỊ TÚ SPACE** gồm:<br>• **Quản trị website (`#admin`)**: Studio cắt/thay ảnh đại diện 3D 1 chạm, sửa nhanh Trang chủ, đổi Bốn mùa 3D, sửa link Logo TikTok/Instagram/Facebook cuối trang, đóng/mở đăng ký, khóa/mở tài khoản người dùng, cấu hình OAuth.<br>• **Chỉnh sửa CV (`#profile`)**: Chỉnh sửa chuyên sâu thẻ dự án Accordion, nhóm kỹ năng Bento, cột mốc hành trình và CV A4. |
| **Bạn bè / Khách hàng / Thành viên** | Đăng ký tài khoản mới bằng Email tại `/app.html?auth=register` hoặc đăng nhập | Sở hữu **Không gian riêng tư độc lập** gồm 2 nhóm rõ ràng:<br>• **TIỆN ÍCH CÁ NHÂN**: Tổng quan, Bảng việc Kanban, Lịch hẹn, Ghi chú (`.txt`), Tài liệu riêng (10 MB/tệp), Sổ thu chi VND, Thói quen (chuỗi ngày 🔥), Liên kết nhanh, Nhạc Lofi/Spotify/YouTube, Trợ lý & Gemini AI, Pomodoro & Công cụ.<br>• **HỘP THƯ & ĐA KÊNH**: Hộp thư tập trung, Khách hàng, Kênh kết nối 1 chạm, Mẫu trả lời, Thành viên, Báo cáo.<br>• **Tuyệt đối không thấy** menu sửa Trang chủ/CV và bị chặn `403 Forbidden` nếu gọi API quản trị. |

---

## 3. Kiến Trúc AI Tiến Hóa Hàng Ngày (Zero-Code Model Upgrade)

Khi Google hoặc các hãng AI tung ra thế hệ model mới mỗi ngày/mỗi tháng (ví dụ `gemini-2.5-pro`, `gemini-3.5-flash`, `gemini-4.0-...`), bạn **không cần sửa code hay biên dịch lại**:

1. Đăng nhập vào `/app.html#settings` (mục **Kết nối Gemini của bạn & Nâng cấp Model AI**).
2. Nhấn nút **`🔍 Dò Model mới nhất từ Google`** (`GET /api/ai/models`) — máy chủ sẽ hỏi trực tiếp API chính thức của Google để lấy danh sách tất cả model tạo sinh mới nhất mà API Key của bạn được phép dùng.
3. Chọn từ danh sách hoặc **gõ trực tiếp mã model mới bất kỳ** vào ô `Thế hệ Model AI đang dùng` rồi bấm **Áp dụng Model AI** (`PUT /api/ai/model`).
4. Nếu bạn đang đăng nhập bằng tài khoản Admin `quoctu003`, model mới sẽ trở thành model mặc định cho quyền chủ website; mỗi người dùng kết nối API key riêng cũng tự chọn được model riêng của họ (lưu bền vững trong `App_Data/site-private.json`).

---

## 4. Bản Đồ Mã Nguồn (Dễ Đọc, Dễ Sửa Chữa)

### A. Backend (`TuInbox/server/`)
- `Program.cs` — Khởi tạo máy chủ .NET 10, Cookie Auth, CSRF, phân tách không gian (`ShopId + UserId`), SSE thời gian thực và API nghiệp vụ cốt lõi.
- `SiteStore.cs` — Lưu trữ Hồ sơ 3D công khai (`PublicProfile`), cài đặt chung (`WebsiteSettings`), mã hóa API Key (`DataProtection`) và bộ quản lý nâng cấp Model AI (`GeminiService`).
- `PersonalSiteEndpoints.cs` — Các endpoint `/api/public/profile`, `/api/profile`, `/api/ai/models`, `/api/ai/model`, `/api/ai/chat`, `/api/music`.
- `AdminEndpoints.cs` — Các endpoint đặc quyền chủ website (`/api/admin/overview`, `/api/admin/season`, `/api/admin/settings`, `/api/admin/accounts`).
- `ChannelConnections.cs`, `SocialLogin.cs`, `ChannelHistory.cs` — Kết nối 1 chạm Telegram, Facebook Fanpage, Instagram, Zalo OA, TikTok & OAuth.
- `Migrations.cs` & `Models.cs` — Mô hình dữ liệu EF Core SQLite & cơ chế tự nâng cấp bảng an toàn không mất dữ liệu cũ.

### B. Frontend Công Khai & 3D (`TuInbox/site/dist/`)
- `index.html`, `portfolio.js` — Trang chủ 3D song ngữ VI/EN, tự động đồng bộ dữ liệu thật từ `/api/public/profile`.
- `portfolio-motion.js`, `portfolio-fx.js`, `portfolio-3d.css`, `portfolio-layout.css` — Động cơ 3D Bốn mùa (Xuân, Hạ, Thu, Đông), lá bài Tây & xúc xắc 6 mặt chuẩn quang học, thẻ Hồ sơ Hologram 3D và dải Logo mạng xã hội cuối trang.
- `cv.html`, `personal.js` — Trang Hồ sơ CV chuẩn A4 hỗ trợ đổi nền Sáng/Tối và In / Xuất PDF sắc nét.

### C. Không Gian Làm Việc Sau Đăng Nhập (`TuInbox/site/dist/`)
- `app.html`, `app.js`, `core.js` — Khung điều phối SPA, quản lý phiên, phím tắt `Ctrl+K`, đồng hồ Pomodoro và kết nối thời gian thực SSE.
- `views.js` — Giao diện toàn bộ tiện ích cá nhân (Kanban, Lịch, Ghi chú, Tài liệu, Thu chi, Thói quen, Liên kết, Công cụ) và Hộp thư đa kênh.
- `extensions.js` — Studio Ảnh đại diện 3D, Trình quản trị Tú Space (`#admin`), Chỉnh sửa CV (`#profile`), Trình phát nhạc (`#music`) và Trợ lý AI + Nâng cấp Model (`#chatbot`, `#settings`).
- `social.js` — Hộp thoại liên kết nhanh 1 chạm các kênh mạng xã hội về hộp thư chung.

---

## 5. Đóng Gói Xuất Bản Lên Hosting / VPS

Khi muốn đóng gói bản Release chính thức để đưa lên máy chủ Windows hoặc Docker Linux:

```powershell
powershell -ExecutionPolicy Bypass -File TuInbox\XUAT_BAN.ps1
```

Gói xuất bản sạch sẽ được tạo tại `TuInbox/outputs/TuSpace.zip` (tự động loại trừ `App_Data` cá nhân để bảo vệ tuyệt đối mật khẩu và khóa API của bạn).
