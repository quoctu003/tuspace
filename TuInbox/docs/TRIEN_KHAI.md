# Chạy và triển khai

Hướng dẫn hiện hành ở **[deployment/README.md](../deployment/README.md)**, gồm DNS, HTTPS, Docker, chuyển dữ liệu, kiểm tra và sao lưu/khôi phục.

Trên máy cá nhân: mở `TuSpace.sln` ở gốc repository, nhấn F5 hoặc Ctrl+F5 với profile TuSpace. Trang chủ ở http://localhost:5188; các chức năng phía trong dùng cùng máy chủ. Đăng nhập **quoctu003** bằng mật khẩu đã chọn; xem [quyền chủ website](QUYEN_CHU_WEBSITE.md).

Xuất bản từ solution: nhấp phải dự án TuSpace → Publish → Windows. Profile sinh `TuInbox/outputs/publish` cho Windows x64 với runtime .NET 10.0.15. `XUAT_BAN.ps1` phục vụ CI đóng gói cùng dự án thành ZIP. Linux/Docker dùng cùng thư mục mã nguồn TuInbox. Các tệp BAT đã được bỏ. Gói triển khai không chứa dữ liệu riêng; chuyển `server/App_Data` riêng tư theo hướng dẫn hosting.

Các biến cho hosting khác: `ASPNETCORE_ENVIRONMENT=Production`, `AllowedHosts=<tên miền>`, `PublicOrigin=https://<tên miền>`, `Storage__Path=<thư mục bền vững>`, `ForwardedHeaders__KnownProxies__0=<IP proxy thật>`. Không tin mọi proxy. Production yêu cầu HTTPS cho cả cookie phiên và cookie CSRF.

Chạy bản publish: `dotnet TuInbox.dll`. CLI quản trị: `--provision-owner`, `--configure-gemini`, `--check-gemini`, `--check-gemini-response`. Không truyền khóa hoặc mật khẩu trong tham số dòng lệnh. Chạy CLI sửa cấu hình khi ứng dụng đã dừng.

Chưa triển khai lên Internet vì chưa có tên miền và quyền truy cập hosting. Máy hiện chưa cài Docker nên chưa chạy container/Caddy thực tế. Kiểm thử Production đã xác nhận HTTPS forwarded headers, Host filtering, cookie Secure, HSTS và đăng nhập admin trên .NET bằng môi trường riêng.
