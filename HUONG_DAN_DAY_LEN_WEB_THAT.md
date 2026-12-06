# Cẩm Nang Bảo Mật & Đưa Tú Space Lên Web Chạy Thật 24/7 (Có Lưu Trữ Bền Vững, Tự Hồi Phục, Chống Sập)

> **Quan trọng về kiến trúc**: Dự án **Tú Space** là hệ thống Full-Stack `.NET 10` thực thụ có **Cơ sở dữ liệu SQLite WAL, Két mật mã AES-256, Tải tệp Tú Drop, Phòng Chat SSE thời gian thực và Gemini AI**. Vì vậy, không dùng GitHub Pages tĩnh (chỉ chạy HTML), mà cần chạy trên **Cloud Container có ổ đĩa lưu trữ bền vững (`/data`)** hoặc **VPS Linux/Windows**.

Toàn bộ mã nguồn đã được trang bị sẵn:
- **`TuInbox/Dockerfile` + `TuInbox/compose.yaml` + `TuInbox/deployment/Caddyfile`** (Chuẩn VPS Linux + HTTPS tự động + tự khởi động lại khi lỗi).
- **`render.yaml`** (Triển khai tự động từ GitHub lên **Render.com** khu vực Singapore kèm ổ đĩa lưu trữ `Persistent Disk`).
- **`fly.toml`** (Triển khai lên **Fly.io** khu vực Singapore `<35ms` kèm ổ đĩa `Persistent Volume`).
- **`TuInbox/outputs/TuSpace.zip`** (Bản biên dịch độc lập Windows x64 tích hợp sẵn `.NET 10.0.15`, chạy ngay không cần cài SDK).

---

## BƯỚC CHUẨN BỊ QUAN TRỌNG: Đóng gói Dữ liệu Riêng (`quoctu003`, Ảnh đại diện & Khóa AI)

Tài khoản `quoctu003`, ảnh đại diện CV và khóa Gemini của bạn nằm an toàn trong `TuInbox/server/App_Data` và **đã được chặn tuyệt đối trong `.gitignore`** để không bao giờ lộ lên GitHub công khai.

Trước khi chuyển dữ liệu lên máy chủ thật, hãy tắt phiên `F5` đang chạy trong Visual Studio rồi mở PowerShell tại thư mục gốc `t:\Cá Nhân\Tu`:

```powershell
powershell -ExecutionPolicy Bypass -File TuInbox\deployment\Export-LocalData.ps1
```

Lệnh này xuất ra 1 tệp nén bảo mật tại `TuInbox\backups\tuspace-private-....tar.gz` (chứa nguyên vẹn tài khoản `quoctu003`, ảnh đại diện, dữ liệu cá nhân và khóa giải mã `keys/`). **Giữ kín tệp này, chỉ chép riêng lên máy chủ của bạn.**

---

## CÁCH 1 (KHUYÊN DÙNG — BỀN VỮNG NHẤT, TỐC ĐỘ NHANH NHẤT `<25ms`): VPS Ubuntu + Docker Compose + Caddy HTTPS Tự Động

Phù hợp nhất khi thuê 1 VPS Ubuntu 22.04 / 24.04 (1–2 vCPU, 1–2 GB RAM tại Việt Nam hoặc Singapore như Viettel IDC, Nhân Hòa, Vultr, DigitalOcean, Hetzner) kèm tên miền riêng (VD: `quoctu.vn` hoặc `tuspace.id.vn`).

### 1. Trỏ tên miền & bật tường lửa chống tấn công trên VPS
1. Vào trang quản lý DNS của tên miền, tạo bản ghi **`A`** trỏ `@` về địa chỉ IPv4 của VPS (nếu dùng Cloudflare DNS, ban đầu để đám mây xám `DNS Only` để Caddy lấy chứng chỉ SSL, sau khi web lên xanh có thể bật đám mây cam chống DDoS chế độ SSL `Full (Strict)`).
2. SSH vào VPS, cài Docker và khóa chặt tường lửa UFW (chỉ mở cổng `22`, `80`, `443`):
```bash
curl -fsSL https://get.docker.com | sh
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
```

### 2. Tải mã nguồn & cấu hình tên miền
```bash
git clone https://github.com/quoctu003/tuspace.git /opt/tuspace
cd /opt/tuspace/TuInbox
cp deployment/.env.example deployment/.env
nano deployment/.env
```
Sửa 2 dòng trong `deployment/.env`:
```env
DOMAIN=ten-mien-cua-ban.vn
ACME_EMAIL=email-cua-ban@gmail.com
MAX_SHOP_BYTES=209715200
```

### 3. Nạp nguyên vẹn tài khoản `quoctu003` + ảnh đại diện lên VPS và chạy 24/7
Từ máy Windows của bạn, đẩy riêng tệp sao lưu lên VPS qua `scp`:
```powershell
scp TuInbox\backups\tuspace-private-*.tar.gz root@IP_VPS_CUA_BAN:/root/tuspace-backup.tar.gz
```
Trên VPS, chạy lệnh nạp dữ liệu và bật hệ thống HTTPS tự hồi phục:
```bash
cd /opt/tuspace/TuInbox
docker compose --env-file deployment/.env build
sh deployment/restore.sh /root/tuspace-backup.tar.gz
rm -f /root/tuspace-backup.tar.gz
```
*(Gõ `RESTORE` khi được hỏi — nếu muốn tạo mới hoàn toàn không mang dữ liệu cũ thì thay `restore.sh` bằng `docker compose --env-file deployment/.env run --rm --no-deps app --provision-owner && docker compose --env-file deployment/.env up -d`).*

**Xong 100%!** Hệ thống tự xin chứng chỉ HTTPS khóa xanh, tự xoay vòng log (`max 30MB`), tự kiểm tra `/health` mỗi 25 giây và tự khởi động lại nếu VPS mất điện hay khởi động lại (`restart: always`).

---

## CÁCH 2 (KHÔNG CẦN QUẢN TRỊ LINUX — TRIỂN KHAI TỪ GITHUB): Render.com hoặc Fly.io

Dự án đã có sẵn tệp cấu hình tự động `render.yaml` và `fly.toml` ở thư mục gốc.

### Lựa chọn 2A — Render.com (Giao diện kéo thả trên Web)
1. Mã nguồn đã được đẩy sẵn lên GitHub (`https://github.com/quoctu003/tuspace` — tuyệt đối không chứa `App_Data`).
2. Đăng nhập [dashboard.render.com](https://dashboard.render.com) → chọn **New +** → **Blueprint** → chọn kho `quoctu003/tuspace`.
3. Render tự đọc tệp `render.yaml`, tự chọn vùng **Singapore**, gắn ổ đĩa lưu trữ vĩnh viễn **`tuspace-data` (`2 GB`) vào `/data`** và bật HTTPS miễn phí `https://tuspace-xxxx.onrender.com` (có thể gắn tên miền riêng miễn phí).
4. Sau khi dịch vụ báo **Live**, mở tab **Shell** trên Render Dashboard và chạy:
   ```sh
   dotnet TuInbox.dll --provision-owner
   ```
   *(Lưu ý: Tạm dừng dịch vụ hoặc chạy ngay lần đầu để tạo tài khoản chủ website `quoctu003`; sau đó đăng nhập `/app.html?auth=login` → vào `#admin` tải lại ảnh đại diện & nhập khóa Gemini).*

### Lựa chọn 2B — Fly.io (Máy chủ Singapore siêu mượt `<35ms`)
1. Cài Fly CLI trên máy Windows: `winget install Fly.Flyctl` rồi chạy `fly auth login`.
2. Tại thư mục gốc `t:\Cá Nhân\Tu`, chạy 3 lệnh:
   ```powershell
   fly launch --copy-config --no-deploy
   fly volumes create tuspace_data --region sin --size 2
   fly deploy
   ```
3. Mở `https://tuspace-quoctu.fly.dev/health` để xác nhận `"database": "ok"`.

---

## CÁCH 3 (MIỄN PHÍ 100% & CHỐNG DDOS TẦNG CLOUDFLARE): Chạy `TuSpace.zip` Ngay Trên Máy/Mini-PC Của Bạn Qua Cloudflare Tunnel

Nếu bạn có máy tính / Mini-PC bật thường xuyên và có 1 tên miền gắn trên Cloudflare:
1. Giải nén `TuInbox\outputs\TuSpace.zip` ra một thư mục cố định (VD: `D:\TuSpaceServer`), chép thư mục `TuInbox\server\App_Data` vào cạnh `TuInbox.exe` để giữ nguyên tài khoản `quoctu003` và ảnh đại diện.
2. Khởi chạy máy chủ ở chế độ Production chỉ lắng nghe nội bộ `127.0.0.1:5188` (không mở port modem/router, hacker không thể quét thấy IP nhà bạn!):
   ```powershell
   $env:ASPNETCORE_ENVIRONMENT = "Production"
   $env:AllowedHosts = "ten-mien-cua-ban.vn"
   $env:PublicOrigin = "https://ten-mien-cua-ban.vn"
   $env:ForwardedHeaders__TrustPrivateNetworks = "true"
   D:\TuSpaceServer\TuInbox.exe --urls http://127.0.0.1:5188
   ```
3. Vào **Cloudflare Zero Trust → Networks → Tunnels → Create a tunnel**, cài dịch vụ `cloudflared` trên Windows theo 1 dòng lệnh của Cloudflare và trỏ Public Hostname `ten-mien-cua-ban.vn` về `http://127.0.0.1:5188`. Cloudflare sẽ đứng trước làm lá chắn chống DDoS và cấp HTTPS toàn cầu miễn phí!
