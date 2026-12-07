# Tú Space — Thư Mục Mã Nguồn Ứng Dụng (`TuInbox/`)

Thư mục này chứa toàn bộ mã nguồn máy chủ **ASP.NET Core 10**, giao diện **3D Portfolio & Personal OS**, cấu hình **Docker**, công cụ đóng gói phát hành **Windows x64** và hơn **300 bài kiểm thử tự động** của hệ sinh thái **Tú Space**.

> 💡 **Điểm mở chuẩn:** Hãy mở **`../TuSpace.sln`** ở thư mục gốc bằng Visual Studio 2026 / VS Code rồi nhấn **`F5`** (hoặc xem hướng dẫn tổng quan đầy đủ tại [**README chính ở thư mục gốc**](../README.md)).

---

## Cấu trúc Thành phần trong `TuInbox/`

| Thư mục / Tệp | Vai trò |
| :--- | :--- |
| **`server/`** | Máy chủ `ASP.NET Core 10 Minimal APIs` (`TuInbox.csproj`): Xác thực Cookie `HttpOnly`, bảo vệ `CSRF`, `Strict CSP`, lá chắn `SecurityShield`, đồng bộ thời gian thực `SSE`, kết nối `Google Gemini AI`, và lưu trữ kép `SQLite WAL` / `PostgreSQL`. |
| **`site/dist/`** | Giao diện ES2026 thuần được ánh xạ trực tiếp làm `wwwroot`: Trang chủ 3D đa thế giới (`index.html`), Sảnh 6 lá bài bí ẩn & Xúc xắc 3D (`#bo-bai`), Hồ sơ CV chuẩn in A4 (`cv.html`) và Hệ điều hành cá nhân 9 trung tâm (`app.html`). |
| **`chatbot/knowledge.json`** | Cơ sở tri thức chuẩn hóa của Trợ lý AI Tú Space. |
| **`tests/`** | Bộ kiểm thử tự động toàn diện: 8 bộ kiểm thử giao diện/đồ họa 3D (`.mjs`), kiểm thử hợp đồng C# (`SocialContract`), và 7 bộ kiểm thử tích hợp API, phân quyền, bảo mật proxy & gói phát hành (`.py`). |
| **`docs/`** | Tài liệu kỹ thuật chuyên sâu: [`KIEN_TRUC_DU_AN.md`](./docs/KIEN_TRUC_DU_AN.md), [`QUYEN_CHU_WEBSITE.md`](./docs/QUYEN_CHU_WEBSITE.md), [`TRIEN_KHAI.md`](./docs/TRIEN_KHAI.md). |
| **`deployment/`** | Cấu hình triển khai máy chủ thực tế (`Caddyfile`, hướng dẫn Windows/Linux, công cụ sao lưu dữ liệu riêng tư `Export-LocalData.ps1`). |
| **`Dockerfile` & `compose.yaml`** | Đóng gói Container Linux đa tầng chạy dưới quyền người dùng phi đặc quyền (`$APP_UID`) kèm lệnh tự kiểm tra sức khỏe `--healthcheck`. |
| **`XUAT_BAN.ps1`** | Đóng gói bản phát hành Windows x64 độc lập (`outputs/TuSpace.zip`), tự động loại trừ tuyệt đối dữ liệu cá nhân `App_Data` và khóa bí mật. |
