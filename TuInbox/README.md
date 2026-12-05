# Tú Space — Website cá nhân và không gian làm việc

Dự án chính của Đỗ Quốc Tú: trang chủ dạng CV với hiệu ứng neon, đăng ký/đăng nhập và ứng dụng nhiều không gian độc lập. Toàn bộ dùng chung một dự án `server/TuInbox.csproj`, một giao diện `site/dist` và dữ liệu thật ở `server/App_Data`. Không còn luồng chạy qua dự án cũ.

**`../TuSpace.sln` là điểm mở và chạy duy nhất.** Solution chứa một dự án web, không có dự án frontend cần chạy riêng. Các tệp BAT và launcher PowerShell cũ đã được bỏ.

## Chạy bản đầy đủ

Visual Studio 2026 + .NET 10 SDK: mở `../TuSpace.sln`, chọn profile **TuSpace**, nhấn **F5 / Ctrl+F5**. Trình duyệt được cấu hình mở trang chủ tại `http://localhost:5188`.

VS Code + C# Dev Kit: mở thư mục gốc repository; cấu hình `.vscode` nạp cùng `TuSpace.sln` và cùng dự án web. Nhấn F5 để chạy profile **TuSpace**. Cả hai IDE dùng `server/Properties/launchSettings.json`, không ghi mật khẩu hoặc API key trong file khởi động.

Dữ liệu vẫn ở `server/App_Data`. Khóa thư mục được lấy trước migration, phục hồi tin đang gửi và lệnh CLI; chạy trùng sẽ dừng phiên mới trước khi sửa dữ liệu của phiên đang hoạt động.

Mở **http://localhost:5188** để xem trang cá nhân; nút Đăng ký tạo tài khoản và không gian mới. Ứng dụng tại `/app.html`. Tài khoản chủ website **quoctu003** đã được thiết lập trên máy bằng mật khẩu Tú đã chọn. Mật khẩu được băm, không có trong mã nguồn. Người dùng mới đăng ký bằng email và mật khẩu ít nhất 12 ký tự. Bản chạy này nhận người đăng ký thật và lưu dữ liệu SQLite trên máy chủ.

**Tú đăng nhập bằng `quoctu003`**, mở **Trang cá nhân & CV** để chỉnh ảnh, giới thiệu, học vấn, kinh nghiệm, kỹ năng và dự án. Mục **Quản trị website** quản lý tài khoản, mở/đóng đăng ký, tên ứng dụng, màu giao diện, thông báo, mức hiệu ứng và cấu hình cấp quyền mạng xã hội. Người đăng ký một shop khác không có quyền sửa CV. Xem `docs/QUYEN_CHU_WEBSITE.md`.

Ứng dụng chỉ chạy bằng API và dữ liệu máy chủ thật. Không còn chế độ dữ liệu mẫu hoặc tự mở tài khoản mẫu khi backend lỗi. Hộp thư mới để trống đến khi có tin từ kênh đã liên kết. File mẫu cũ chỉ còn trong `tests/fixtures`, không phát hành ra web.

## Các chức năng đã triển khai

| Nhóm | Hoạt động |
| --- | --- |
| Trang cá nhân | Giao diện Portfolio 3D Motion Plus Magic do Tú cung cấp: bài, xúc xắc, cực quang, đổi mùa; chỉnh hồ sơ, thẻ dự án, nhóm kỹ năng, hành trình, chọn mùa trong trang admin; nền tự động, bản in CV |
| Liên hệ website | Khách gửi tin thật vào hộp thư chủ, chủ trả lời trên web; khách xem phản hồi trong phiên trình duyệt riêng, không thấy ghi chú nội bộ |
| Quản trị website | Tổng quan tài khoản/không gian/kênh, tùy chỉnh chung, mở/đóng đăng ký, khóa/mở tài khoản và vô hiệu phiên đăng nhập |
| Tài khoản | Đăng ký, đăng nhập, đăng xuất, đổi mật khẩu, vô hiệu phiên cũ khi đổi mật khẩu, tạo bộ 8 mã khôi phục dùng một lần khi quên mật khẩu |
| Không gian / shop | Tạo thêm không gian, chuyển không gian bằng cùng tài khoản; dữ liệu tách theo ShopId |
| Thành viên | Chủ shop tạo liên kết mời theo email, có hạn 48 giờ, dùng một lần; nhân viên được bật/tắt quyền truy cập |
| Hộp thư | Ba cột, lịch sử chat, trả lời, ghi chú nội bộ, bộ lọc trạng thái/kênh/người phụ trách, tìm theo tên/nội dung/nhãn |
| Xử lý hội thoại | Chờ xử lý, đang xử lý, đã xử lý; tin mới tự mở lại; ưu tiên, giao người xử lý và đặt lịch theo dõi |
| Khách hàng | Chỉnh tên, email, điện thoại, thông tin bổ sung, nhãn; mở hội thoại từ danh sách khách |
| Tin nhắn | Lưu trước khi gửi, trạng thái đang gửi/được nền tảng nhận/lỗi; idempotency theo ClientId và mã sự kiện; gửi lại có xác nhận |
| Kênh | Đăng nhập/cấp quyền Facebook Page và Instagram Professional; đồng bộ lô tin gần nhất, gia hạn Instagram; adapter văn bản Facebook Messenger, Instagram Direct, Zalo OA, Telegram Bot và TikTok Business; cấu hình token mã hóa ở máy chủ; webhook xác thực |
| Mẫu trả lời | Tạo/sửa/xóa/sao chép, chọn từ hộp soạn tin, thay `{{ten}}` bằng tên khách |
| Công việc | Thêm/sửa/xóa, ba trạng thái Kanban, hạn hoàn thành và nhãn |
| Lịch | Xem theo tháng, chuyển tháng, tạo/sửa/xóa lịch hẹn |
| Ghi chú | Thêm/sửa/xóa, tìm nội dung, gắn nhãn; văn bản thuần, không chạy HTML người dùng nhập |
| Tài liệu | Upload tối đa 10 MB/tệp (quota mặc định 100 MB/không gian), tải xuống và xóa; lưu ngoài wwwroot, kiểm tra quyền từng lần tải |
| Thu chi | Sổ giao dịch cá nhân theo VND, lọc theo tháng, phân loại thu/chi, biểu đồ chi tiêu theo danh mục, tổng thu/tổng chi/chênh lệch |
| Thói quen | Thêm/sửa/xóa và đánh dấu hoàn thành theo ngày, xem 7 ngày gần nhất |
| Liên kết | Lưu/sửa/xóa, nhãn, chỉ nhận URL http/https |
| Nhạc | Lưu/sửa/xóa thư viện Spotify và YouTube, mở trình phát chính thức; giữ trình phát khi chuyển mục |
| Chatbot | 16 chủ đề hướng dẫn Tú Space, phản hồi có nguồn, lịch sử trò chuyện riêng; không chứa dữ liệu cửa hàng từ dự án sao chép |
| CV công khai | Chỉ tài khoản chủ website được lưu hồ sơ, ảnh và nội dung CV; bản công khai có nút in/lưu PDF |
| Công cụ | Pomodoro 25 phút, đếm từ/ký tự, gọn khoảng trắng, xuất TXT, định dạng JSON, JSON array sang CSV có chống công thức bảng tính |
| AI | Endpoint OpenAI Responses, gợi ý bản nháp chat và hỗ trợ soạn nội dung; chỉ bật khi máy chủ có cấu hình |
| Báo cáo | Hội thoại theo khoảng thời gian và kênh, tin đến 7 ngày, thời gian phản hồi đầu tiên từ tin đã lưu |
| Tiện ích chung | Tìm kiếm toàn ứng dụng, Ctrl/⌘+K, thông báo trong ứng dụng, giao diện sáng/tối, manifest để thêm lối tắt trên điện thoại |
| Dữ liệu | Xuất dữ liệu cá nhân JSON; chủ shop xuất khách/hội thoại/tin/mẫu trả lời, không kèm token |

Ứng dụng dùng SSE để cập nhật hộp thư khi có thay đổi. Người dùng cần giữ ứng dụng mở để thấy nhắc hẹn và hoàn thành Pomodoro. Không có push khi đóng ứng dụng, đồng bộ ngân hàng hay đồng bộ Google Calendar.

Gemini đã được nối ở máy chủ và kiểm tra tạo câu trả lời thật với `gemini-3.5-flash-lite`. Khóa được mã hóa trong App_Data, không nằm trong giao diện hoặc mã nguồn. Khóa mặc định dành riêng cho chủ website; người dùng khác có thể nối khóa của họ trong Cài đặt. API OpenAI chỉ là lựa chọn dự phòng nếu quản trị cấu hình riêng; giao diện không tự giả lập nội dung AI.

## Phân quyền

- Chủ shop quản lý khách hàng, tất cả hội thoại, kênh, báo cáo, lời mời và nhân viên của shop.
- Nhân viên chỉ xem hội thoại chưa giao và hội thoại được giao cho mình; chỉ được nhận hội thoại cho chính mình.
- Công việc, lịch, ghi chú, tài liệu, thu chi, thói quen và liên kết kiểm tra đồng thời **ShopId + UserId**. Chủ shop không đọc dữ liệu cá nhân của nhân viên.
- Mỗi tài khoản có thể thuộc nhiều shop. Lời mời cần được mở bằng tài khoản đúng email. Ứng dụng chưa xác minh quyền sở hữu email; liên kết lời mời là bí mật dùng một lần.

## Kết nối năm kênh thật

Xem `docs/KET_NOI_KENH.md`. Mã adapter và kiểm thử webhook có sẵn; **chưa kiểm thử đầu cuối với tài khoản thật**, vì chưa có token và quyền của chủ tài khoản. Trạng thái “đã cấu hình” khác “có hoạt động”: hệ thống chỉ đánh dấu có hoạt động khi nhận sự kiện đã xác thực.

Instagram dùng Instagram API với Instagram Login cho tài khoản Professional. Telegram là Bot. Zalo là Official Account. TikTok là Business Messaging và cần được TikTok phê duyệt. Không tự động kết nối tài khoản cá nhân bằng mật khẩu hay cookie.

## Kiến trúc và lưu trữ

- ASP.NET Core 10 Minimal APIs, EF Core 10 + SQLite, cookie authentication, PBKDF2-SHA256, antiforgery header.
- Frontend HTML/CSS/JavaScript module, không cần npm hay CDN để chạy. Font Manrope và giấy phép đi kèm.
- Database `server/App_Data/inbox.db`, tệp riêng tại `App_Data/files`, key ring tại `App_Data/keys` (không đưa vào Git).
- `Storage:Path` / `Storage__Path` đổi nơi lưu. Một triển khai ứng dụng với volume bền vững; SQLite WAL.
- Các bảng: Accounts, Shops, Members, Invitations, Channels, Contacts, Conversations, Messages, Templates, Records, Files, Audits.
- Bản đầu tạo schema bằng `EnsureCreated`, hiện đã có bộ `DatabaseMigrator` (`SchemaMigrations`) tự động nâng cấp an toàn cho database SQLite cũ khi thêm bảng/chỉ mục mới mà không xóa dữ liệu thật.

## Kiểm tra

```powershell
dotnet build server -o tests/.qa/build
npm install --prefix tests/.qa/dom --no-save happy-dom@21.0.4
python tests/integration_test.py
python tests/owner_test.py
python tests/production_test.py
node tests/public_test.mjs
node tests/runtime_failure_test.mjs
python tests/website_chat_test.py
node tests/render_test.mjs
node tests/extension_test.mjs
node tests/dom_test.mjs
node tests/motion_test.mjs
python tests/social_api_test.py
dotnet run --project tests/SocialContract -c Release
node --check site/dist/app.js
```

Integration test tự mở instance cổng 5190 và tạo database riêng trong `tests/.qa/<mã ngẫu nhiên>`, không dùng dữ liệu cá nhân; tạo các tài khoản thử, kiểm tra CSRF, tách shop, quyền nhân viên, tin nhắn trùng, mở lại hội thoại, CRUD, upload, export và các webhook giả lập có chữ ký. Không gọi API gửi tin đến nền tảng thật. Test khởi động lại tiến trình để kiểm tra khả năng lưu bền và phiên đăng nhập.

## Đưa lên mạng

Xem `docs/TRIEN_KHAI.md`. Bản đầy đủ cần host hỗ trợ .NET 10, HTTPS và volume dữ liệu. Không dùng GitHub Pages/Sites static để chạy API .NET. Dockerfile đã chuẩn bị; chưa chạy Docker trong phiên xây dựng này.

Trước khi mở đăng ký rộng rãi: bổ sung xác minh email và khôi phục mật khẩu qua email, điều khoản/quyền riêng tư theo dịch vụ thực tế, giới hạn lưu trữ/quota mỗi người dùng, giám sát/sao lưu và kiểm thử tải/bảo mật. Đây là các hạng mục vận hành còn lại, không phải tính năng đã hoàn thành. Hiện có CLI đặt lại mật khẩu cho quản trị máy chủ:

```powershell
cd server
dotnet run --no-launch-profile -- --reset-password
```

Lệnh hỏi email và mật khẩu mới trong terminal, không in mật khẩu. Nó đổi security stamp để vô hiệu các phiên cũ.

## Các tệp chính

- `site/dist/index.html`: bố cục trang cá nhân; chủ chỉnh nội dung và mùa trong Trang cá nhân & CV sau khi đăng nhập.
- `site/dist/app.js`, `core.js`, `views.js`, `styles.css`: ứng dụng.
- `server/Program.cs`: API, xác thực, kiểm tra quyền, bảo vệ CSRF.
- `server/Models.cs`: schema EF Core và mật khẩu.
- `server/Services.cs`: tenant context, adapter nền tảng, xác thực và chuẩn hóa webhook, SSE.
- `server/WebsiteChat.cs`: kênh chat website có cookie phiên khách, xác thực CSRF, chống gửi trùng và giới hạn tần suất.
- `server/ChannelConnections.cs`: kiểm tra tài khoản/webhook và ngắt kết nối.
- `server/SocialLogin.cs`, `ChannelHistory.cs`, `site/dist/social.js`: cấp quyền chính thức, chọn tài khoản, webhook Meta chung, đồng bộ tin gần nhất và gia hạn Instagram.
- `site/dist/portfolio*.js/css`: trang chủ từ giao diện chủ cung cấp, không chứa nội dung thành tích giả.
- `docs/PHAM_VI_VA_LO_TRINH.md`: quyết định sản phẩm, nguồn tham khảo và các bước phát triển tiếp.

## Triển khai tên miền chính

Xem **[deployment/README.md](deployment/README.md)**. Trong Visual Studio, nhấp phải dự án **TuSpace → Publish → Windows**. Profile xuất cùng một dự án dưới dạng Windows x64 kèm .NET 10.0.15 vào `outputs/publish`. CI có script `XUAT_BAN.ps1` tạo `outputs/TuSpace.zip`; ZIP không chứa tài khoản, mật khẩu hoặc API key. Linux dùng cùng mã nguồn qua Docker Compose với Caddy HTTPS, proxy tin cậy và volume dữ liệu riêng.

Muốn giữ admin và khóa Gemini đã cấu hình trên máy, dừng ứng dụng rồi dùng `deployment/Export-LocalData.ps1` và chuyển bản sao lưu riêng tư lên volume máy chủ. Không ghi mật khẩu mặc định vào mã nguồn để tái tạo admin khi cài mới; dùng CLI `--provision-owner` ở máy chủ.

## Cách dùng bản hiện tại

Trang chủ giữ phong cách của `Portfolio_3D_Motion_Plus_Magic.html`, đã thay Abc, các kỹ năng, số năm và dự án minh họa bằng dữ liệu hồ sơ. Font và hiệu ứng được phục vụ tại máy chủ, không cần CDN. Chủ đăng nhập `quoctu003`, mở **Trang cá nhân & CV** để sửa nội dung. Các mục bỏ trống được ẩn; thống kê đếm từ số mục thật đã công khai.

Trong **Quản trị website → Cấp quyền mạng xã hội**, chủ cấu hình ứng dụng Facebook/Instagram và callback trên tên miền HTTPS. Trong **Kênh kết nối**, bấm Đăng nhập & cấp quyền, chọn tài khoản rồi kiểm tra webhook bằng tin thật. Zalo OA, Telegram Bot và TikTok Business dùng thông tin API nền tảng cấp. Xem [hướng dẫn hiện hành](docs/KET_NOI_KENH.md). Nút kiểm tra Telegram đọc bot và webhook; Facebook/Instagram kiểm tra danh tính token. Zalo/TikTok hiện báo rõ chưa xác minh token qua API và cần sự kiện webhook có chữ ký. Không tự gắn trạng thái có hoạt động chỉ vì lưu một token.

Liên kết dùng các API được nền tảng cấp quyền: Facebook Page, Instagram Professional, Zalo OA, Telegram Bot và TikTok Business. Facebook/Instagram có luồng OAuth trên trang chính thức và tải lô hội thoại gần nhất sau khi cấu hình ứng dụng. Zalo, Telegram và TikTok hiện dùng token/webhook. Chưa đồng bộ toàn bộ lịch sử hoặc hộp thư cá nhân ngoài phạm vi API; cần quyền ứng dụng và máy chủ HTTPS.

## Giao diện trang chủ hiện tại

Bốn lựa chọn Xuân/Hạ/Thu/Đông và tự đổi mùa chỉ nằm trong **Trang cá nhân & CV** của admin. Trang công khai không còn các nút này hoặc công tắc nền động. Nền tự chạy bằng một canvas có giới hạn pixel/tốc độ và CSS transform; giảm chi tiết trên thiết bị yếu, dừng khi tab bị ẩn và tôn trọng cài đặt giảm chuyển động của thiết bị. Chưa đo FPS trên thiết bị thật.
