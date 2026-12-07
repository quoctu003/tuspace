# Kiến Trúc Hệ Thống & Sổ Tay Bảo Trì — Tú Space

Tài liệu này tóm tắt toàn bộ kiến trúc kỹ thuật của **Tú Space** để bất kỳ kỹ sư phần mềm nào đọc kho mã nguồn hoặc bảo trì dự án trong **Visual Studio / VS Code** đều nắm bắt được toàn cục chỉ trong vài phút.

---

## 1. Triết Lý Kiến Trúc: Một Solution Hợp Nhất (Unified Zero-Bloat Monolith)

Toàn bộ hệ thống (Backend `.NET 10` + Lưu trữ `SQLite / PostgreSQL` + Động cơ Đồ họa 3D 60 FPS + Không gian Personal OS 9 trung tâm) nằm gọn trong **1 Solution duy nhất**:

- **Điểm khởi chạy duy nhất**: `TuSpace.sln` ➔ Dự án `TuInbox/server/TuInbox.csproj` (profile `TuSpace`, mặc định lắng nghe tại `http://localhost:5188`).
- **Không cần bước biên dịch Frontend rời rạc**: `TuInbox.csproj` ánh xạ trực tiếp thư mục `TuInbox/site/dist` làm `wwwroot`. Mọi mô-đun giao diện sử dụng chuẩn **ES2026 Modules** nguyên bản, đảm bảo sửa HTML/CSS/JS/C# là chạy ngay lập tức khi nhấn **`F5`**.
- **100% Nghiệp vụ & Dữ liệu Thật**: Không tồn tại chế độ demo hay tài khoản giả lập; mọi dữ liệu người dùng và cài đặt mật mã được lưu trữ cô lập ngoài cây mã nguồn.

---

## 2. Dòng Chảy Trang Chủ 3D & Hệ Thống 6 Thế Giới Sự Kiện

Trang chủ (`TuInbox/site/dist/index.html`) tuân thủ bố cục dẫn dắt mạch lạc:
1. **Hero & Dải băng công nghệ (`#hero`, `.marq`)** — Định danh cá nhân, vai trò chuyên môn và lối tắt điều hướng nhanh.
2. **01 · Hồ sơ cá nhân (`#gioi-thieu`)** — Triết lý phát triển sản phẩm, thống kê thực tế và thẻ định danh **3D Holographic Creator ID**.
3. **02 · Năng lực cốt lõi (`#ky-nang`)** — Lưới Bento 2×2 trình bày nhóm công nghệ.
4. **03 · Sản phẩm tiêu biểu (`#du-an`)** — Dải dự án mở rộng ngang (**Horizontal Expanding Accordion**) kèm liên kết GitHub & chi tiết kiến trúc.
5. **04 · Hành trình & Kinh nghiệm (`#hanh-trinh`)** — Lưới cột mốc phát triển, học vấn và kinh nghiệm thực chiến.
6. **05 · Không gian cá nhân (`#khong-gian`)** — Cổng truy cập 9 trung tâm làm việc của Personal OS.
7. **06 · Sảnh Giải Trí 3D (`#bo-bai`)** — Đặt ở phần kết màn ngay phía trên **Mạng xã hội (`#lien-he`)**, quy tụ **Bộ 6 Lá Bài Bí Ẩn**, **Xúc Xắc 3D quỹ đạo parabol** và **Điện Ấn Chương Hoàng Gia (6/6 Seals)**.
8. **Mạng xã hội & Chân trang (`#lien-he`, `footer`)** — Dải biểu tượng điêu khắc 3D (TikTok, Instagram, Facebook, GitHub, LinkedIn, Email).

### Hệ thống Đa Thế Giới 3D (`portfolio-motion.js` + `event-themes.js` + `portfolio-3d.css`)
Chủ sở hữu website có thể chuyển đổi tức thời giữa **6 chế độ giao diện 3D** ngay trong trang Quản trị (`/app.html#admin` hoặc `#profile`) mà không dùng thêm bất kỳ thẻ `<canvas>` phụ nào:
- `'default'` — **Vũ Trụ Hoàng Gia Bốn Mùa** (*Xuân, Hạ, Thu, Đông* hoặc tự đổi theo mùa).
- `'noel'` — **Giáng Sinh An Lành 3D** (Cây thông xoắn ốc 5 tầng xoay 3D, bão tuyết 3 lớp, hộp quà 3D, mũ Noel, bộ bài Giáng Sinh).
- `'tet'` — **Tết Nguyên Đán · Xuân Phú Quý 3D** (Đèn Kéo Quân 12 nan xoay 3D, pháo hoa vòng kép, Múa Lân, bánh chưng 3D, bộ bài Tết).
- `'trungthu'` — **Tết Trung Thu · Đêm Trăng Rằm 3D** (Đèn Ông Sao vát khối 3D, trăng rằm, đèn trời bay 3D, bộ bài Cung Trăng).
- `'halloween'` — **Halloween · Đêm Hội Huyền Bí 3D** (Bí ngô khắc 12 múi xoay 3D phát sáng, lâu đài cổ tích, bộ bài Huyền Bí).
- `'auto'` — **Tự động theo lịch năm** (Tự bật lễ hội đúng dịp, ngày thường hiển thị Vũ Trụ Bốn Mùa).

---

## 3. Phân Quyền & Bảo Mật Đa Không Gian (RBAC & Security Boundaries)

Hệ thống kiểm soát quyền hạn nghiêm ngặt ở cả **tầng API máy chủ** (`site.IsOwner(userId)` + `ShopId` + `UserId`) và **tầng giao diện**:

| Vai trò | Phạm vi Quyền hạn |
| :--- | :--- |
| **Khách truy cập công khai** | Xem Portfolio 3D song ngữ VI/EN, xem/in CV A4 (`/cv.html`), trò chuyện với **AI Digital Twin**, dùng bộ **Tiện ích nhanh** (VietQR, QR Wi-Fi, đóng dấu ảnh CCCD, đổi ngoại tệ) và trải nghiệm **Sảnh 6 Lá Bài & Xúc Xắc 3D**. |
| **Thành viên đã đăng ký** | Sở hữu **Không gian làm việc riêng tư độc lập (`/app.html`)** với trọn bộ 9 trung tâm Personal OS (AI Lab, Bộ não số, Két mật `AES-256-GCM`, Life OS, Phòng Chat, Tú Drop, Bảng trắng & Code, Lịch hẹn, Công cụ nhanh) cùng dữ liệu Kanban/Thu chi/Tài liệu tách biệt hoàn toàn. Bị chặn `403 Forbidden` với mọi API chỉnh sửa trang chủ và quản trị hệ thống. |
| **Admin Chủ Website (`Owner`)** | Toàn quyền thành viên + mở khóa nhóm **Quản trị Tú Space (`#admin` & `#profile`)**: Studio cắt/thay ảnh đại diện 3D 1 chạm, đổi chế độ Bốn mùa & Lễ hội 3D cho trang chủ, biên tập dự án/kỹ năng/hành trình/CV, cập nhật liên kết mạng xã hội, đóng/mở đăng ký công khai và quản lý trạng thái tài khoản. |

---

## 4. Kiến Trúc AI Tiến Hóa Hàng Ngày (Zero-Code Gemini Upgrade)

Khi thế hệ mô hình ngôn ngữ lớn mới ra mắt, quản trị viên và người dùng có khóa API riêng **không cần sửa mã nguồn hay biên dịch lại**:
1. Truy cập `/app.html#settings` ➔ nhấn **`🔍 Dò Model mới nhất từ Google`** (`GET /api/ai/models`).
2. Chọn trực tiếp từ danh sách mô hình khả dụng hoặc nhập mã model mới vào ô cấu hình rồi nhấn **Áp dụng (`PUT /api/ai/model`)**.
3. Khóa API luôn được mã hóa ở trạng thái nghỉ bằng `ASP.NET Core DataProtection` (`TuSpace.GeminiKeys.v1`), tuyệt đối không bao giờ trả ngược về trình duyệt.

---

## 5. Bản Đồ Tệp Nguồn Cốt Lõi

### A. Máy chủ Backend (`TuInbox/server/`)
- `Program.cs` — Cấu hình Kestrel, Strict CSP, HSTS, Cookie Auth, Antiforgery CSRF, Rate Limiting, SSE và kiểm tra sức khỏe `--healthcheck`.
- `SiteStore.cs` — Quản lý cấu hình trang chủ, hồ sơ 3D công khai, đồng bộ đám mây `CloudBlobStore` và dịch vụ `GeminiService`.
- `PersonalSiteEndpoints.cs` — Các API hồ sơ công khai, CV, thư viện nhạc và nâng cấp mô hình AI.
- `SpaceHubEndpoints.cs` — Các API phục vụ 9 trung tâm Personal OS (AI Lab, Hội đồng AI, Két mật AES-256, Life Git, Tú Drop, Phòng Chat, Bảng trắng, Lịch hẹn & Lưu bút).
- `AdminEndpoints.cs` — Các API đặc quyền chủ sở hữu website (`/api/admin/overview`, `/api/admin/season`, `/api/admin/settings`, `/api/admin/accounts`).
- `SecurityShield.cs` — Bảo vệ chống tấn công dò mật khẩu theo từng tài khoản mục tiêu.
- `Migrations.cs` & `Models.cs` — Schema EF Core và trình nâng cấp cơ sở dữ liệu tuần tự an toàn.

### B. Giao diện Công khai & Đồ họa 3D (`TuInbox/site/dist/`)
- `index.html`, `portfolio.js` — Trang chủ 3D song ngữ VI/EN.
- `portfolio-motion.js`, `event-themes.js`, `portfolio-fx.js`, `portfolio-3d.css` — Động cơ chiếu 3D 60 FPS, 6 chế độ Thế giới Bốn mùa & Lễ hội, hiệu ứng nghiêng thẻ kính và cuộn mượt không gây reflow.
- `royal-deck.js`, `royal-games.js`, `royal-mind-games.js`, `royal-game-art.js` — Sảnh 6 lá bài bí ẩn, xúc xắc 3D quỹ đạo parabol, Điện Ấn Chương Hoàng Gia và 12+ trò chơi bàn cờ/trí tuệ.
- `public-ai-widget.js`, `visitor-toolkit.js` — Trợ lý AI Digital Twin (hỗ trợ giọng nói) và hộp công cụ tiện ích nhanh cho khách truy cập.
- `cv.html`, `personal.js` — Hồ sơ CV chuẩn trang A4 hỗ trợ in và lưu PDF.

### C. Không gian Làm việc Personal OS (`TuInbox/site/dist/`)
- `app.html`, `app.js`, `core.js`, `views.js` — Khung điều phối SPA, quản lý phiên, phím tắt `Ctrl+K`, Pomodoro và các công cụ năng suất cá nhân.
- `space-hub.js` — Giao diện và mật mã WebCrypto phía trình duyệt cho 9 trung tâm sáng tạo của Personal OS.
- `extensions.js` — Studio quản trị giao diện 3D trang chủ, trình chỉnh sửa CV chuyên sâu, trình phát nhạc nền và trung tâm cấu hình Gemini AI.

---

## 6. Đóng Gói Xuất Bản Chính Thức

Để xuất bản gói chạy độc lập trên Windows x64 (`TuInbox/outputs/TuSpace.zip`, tự động loại trừ dữ liệu riêng tư `App_Data`):

```powershell
powershell -ExecutionPolicy Bypass -File TuInbox\XUAT_BAN.ps1
```
