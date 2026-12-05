# Chạy Tú Space trên tên miền chính

Bản đầy đủ cần VPS/container hoặc IIS hỗ trợ ASP.NET Core 10 và ổ đĩa lưu dữ liệu lâu dài. GitHub Pages và hosting chỉ nhận HTML không chạy được đăng nhập, database, webhook hay Gemini. Bạn có thể dùng tên miền gốc cho toàn bộ ứng dụng.

## Cách triển khai bằng Docker và HTTPS

1. Trỏ bản ghi DNS `A` của tên miền về IP VPS. Nếu có `AAAA`, phải trỏ đúng IPv6 của VPS hoặc bỏ bản ghi sai. Mở cổng TCP 80, 443 và tùy chọn UDP 443. Cài Docker Engine + Compose theo tài liệu chính thức của hệ điều hành.
2. Chuyển **thư mục mã nguồn TuInbox hiện tại** lên VPS, ví dụ `/opt/tuspace`. Loại trừ `server/App_Data`, `server/bin`, `server/obj`, `outputs`, `backups`, `tests/.qa`, mọi `.env` và `node_modules`. Cần có `server`, `site/dist`, `chatbot`, `deployment`, `Dockerfile`, `.dockerignore`, `compose.yaml`. Không dùng ZIP Windows trên Linux. Đây là cùng một mã nguồn, không có dự án frontend/backend thứ hai.
3. Tại thư mục đó:

```sh
cp deployment/.env.example deployment/.env
nano deployment/.env
```

Đổi `DOMAIN` thành tên miền thật, không có `https://`, ví dụ `quoctu.vn`. Đổi `ACME_EMAIL` thành email nhận thông báo chứng chỉ của bạn. Đây là một tên miền duy nhất; cấu hình chuyển `www` về miền gốc tại DNS/proxy của bạn nếu cần.

```sh
docker compose --env-file deployment/.env config --quiet
docker compose --env-file deployment/.env build
```

## Giữ tài khoản admin và Gemini đã thiết lập trên máy

Đóng cửa sổ đang chạy Tú Space bằng Ctrl+C. Chạy trên máy Windows:

```powershell
powershell -ExecutionPolicy Bypass -File deployment/Export-LocalData.ps1
```

Chuyển **riêng tư** tệp `backups/tuspace-private-....tar.gz` lên VPS. Tệp chứa database, ảnh, tài liệu và key ring giải mã khóa API. Không đăng tệp này lên Git hoặc thư mục web công khai. Ở lần khởi chạy đầu tiên, khi volume dữ liệu còn trống:

```sh
sh deployment/restore.sh /duong-dan-tuyet-doi/tuspace-private-....tar.gz
```

Lệnh này phục hồi tài khoản `quoctu003`, CV, Gemini và mọi dữ liệu hiện có rồi khởi động HTTPS. Dữ liệu nằm trong Docker volume `tuspace_app_data`, tách biệt bản cập nhật mã nguồn.

## Nếu cài mới, không mang dữ liệu từ máy cá nhân

Tạo chủ website bằng CLI trên VPS, nhập tên đăng nhập, tên hiển thị và mật khẩu ẩn:

```sh
docker compose --env-file deployment/.env run --rm --no-deps app --provision-owner
docker compose --env-file deployment/.env up -d
```

CLI không có mật khẩu mặc định trong mã nguồn. Khóa Gemini có thể nhập qua lệnh `run --rm --no-deps app --configure-gemini` hoặc ở Cài đặt khi đã đăng nhập. Không chạy CLI thay đổi cấu hình cùng lúc ứng dụng đang xử lý lưu cấu hình; dừng app trước.

## Kiểm tra sau triển khai

- Mở `https://ten-mien-cua-ban/health`: `database` phải là `ok`.
- Đăng nhập `quoctu003`, mở **Trang cá nhân & CV**, lưu một thay đổi rồi xem lại trang chủ.
- Tạo một tài khoản người dùng khác: tài khoản đó không có quyền sửa CV hay truy cập quản trị website.
- Thêm một ghi chú, upload một tài liệu và khởi động lại app; dữ liệu phải còn.
- Mở **Kênh kết nối**, cấu hình ứng dụng được nền tảng duyệt và URL webhook dưới chính tên miền HTTPS này. Cần thử nhận và trả lời bằng tài khoản thật cho từng kênh.
- `docker compose --env-file deployment/.env logs --tail=80 app caddy` để xem lỗi. Không bật log HTTP body hoặc header chứa token.

Proxy Caddy có IP nội bộ cố định `172.30.23.2`; app chỉ tin forwarded headers từ IP đó và không mở cổng backend trực tiếp ra Internet. Nếu subnet trùng mạng hiện có, thay subnet, hai IP trong Compose và `KnownProxies` tương ứng. Caddy tự xin/gia hạn HTTPS khi DNS và cổng truy cập đã đúng. Không bật Development trên Internet.

## Cập nhật và sao lưu

```sh
sh deployment/backup.sh
docker compose --env-file deployment/.env up -d --build
```

Sao lưu dừng app ngắn để lấy database, file và cấu hình đồng nhất. Giữ bản sao ở nơi riêng tư bên ngoài VPS. Không dùng `docker compose down -v`, vì tùy chọn `-v` xóa volume. Script restore chỉ nhận volume trống và không tự xóa dữ liệu cũ. Luôn sao lưu trước khi nâng cấp database; nâng cấp schema được ghi trong `SchemaMigrations`.

## Tài liệu chính thức và giới hạn kiểm tra

- [ASP.NET Core sau reverse proxy](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer?view=aspnetcore-10.0)
- [Caddy Automatic HTTPS](https://caddyserver.com/docs/automatic-https)
- [Caddy reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)
- [Cài Docker Engine](https://docs.docker.com/engine/install/)

Máy phát triển hiện chưa cài Docker và chưa có tên miền/VPS của bạn, nên chưa chạy container, xin chứng chỉ hoặc kiểm thử Internet. Bản publish và kiểm thử API được chạy trên .NET thật. Spotify/YouTube là trình nhúng chính thức; khả năng phát phụ thuộc nội dung, quyền truy cập và trình duyệt. Các kênh cần quyền API của chủ tài khoản; không có cơ chế vượt qua quyền nền tảng.

## Xuất bản từ TuSpace.sln

Trong Visual Studio: mở `TuSpace.sln`, nhấp phải dự án **TuSpace → Publish → Windows**. Profile `server/Properties/PublishProfiles/Windows.pubxml` xuất cùng dự án ra `outputs/publish`, Windows x64, kèm .NET/ASP.NET Core 10.0.15. CI dùng `XUAT_BAN.ps1` đóng gói thư mục này thành `outputs/TuSpace.zip`. Đây là đầu ra triển khai của solution, không phải một dự án khác.

F5/Ctrl+F5 dùng profile Development tại localhost để phát triển. Hosting phải dùng Production, HTTPS, PublicOrigin, AllowedHosts, thư mục dữ liệu bền vững và reverse proxy tin cậy. IIS cần ASP.NET Core Hosting Bundle/Module; Linux dùng Docker từ cùng mã nguồn như trên. Không dùng launchSettings.json làm cấu hình Production.

Gói triển khai không chứa tài khoản admin hoặc dữ liệu riêng. Để giữ tài khoản `quoctu003`, CV và Gemini hiện có khi chuyển máy: dừng phiên đang chạy, xuất dữ liệu bằng `Export-LocalData.ps1`, chuyển riêng tư và phục hồi vào thư mục được cấu hình bởi `Storage__Path`. Giữ nguyên key ring `keys` để giải mã khóa API. CLI quản trị chỉ chạy khi app đã dừng; cùng khóa dữ liệu bảo vệ cả app và CLI. Cài mới hoàn toàn thì dùng CLI `--provision-owner`; không có mật khẩu mặc định.
