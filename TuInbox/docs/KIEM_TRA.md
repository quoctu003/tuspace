# Kiểm tra bản hiện tại — 04/12/2026

## Kết quả

Build/publish Release thành công, không có cảnh báo hoặc lỗi. Solution ở thư mục gốc đã trỏ đúng đến dự án hiện tại. Các bộ kiểm thử dùng database riêng trong `tests/.qa`, không thay đổi dữ liệu cá nhân.

| Bộ kiểm tra | Số đạt |
| --- | ---: |
| API và dữ liệu: tài khoản, CSRF, tenant, nhân viên, hộp thư, CRUD, file, quota, khôi phục, migration, chạy trùng và khóa dữ liệu | 96 |
| CLI tạo chủ, tên đăng nhập, quyền admin, cài đặt chung, đăng ký, khóa/mở người dùng, nâng cấp schema | 30 |
| Production: proxy HTTPS, Host, cookie Secure/HttpOnly, HSTS, SSE | 11 |
| Render các màn hình, trạng thái rỗng và escape nội dung | 36 |
| URL nhạc, các view mở rộng, phân quyền và chatbot sạch | 22 |
| Tương tác ứng dụng, chọn mùa, cấu hình cấp quyền, SSE qua API giả lập trong kiểm thử DOM | 37 |
| Portfolio 3D/CV, liên hệ, cửa sổ dự án, nội dung an toàn | 26 |
| Chat website thật, nội dung hồ sơ mở rộng, không có dữ liệu mẫu | 20 |
| Backend lỗi không mở chế độ demo hoặc tài khoản giả | 4 |
| Vòng đời nền động: desktop/mobile, giới hạn pixel, nhịp vẽ, tab ẩn, cập nhật cấu hình và giảm chuyển động | 45 |
| API cấp quyền: admin, CSRF, state/cookie, webhook chung, tenant và ngắt liên kết | 22 |
| Hợp đồng Facebook/Instagram qua HTTP giả lập: đổi/gia hạn token, lịch sử, chống trùng, migration | 27 |
| Giao diện đăng ký, đăng nhập, khôi phục và trạng thái đóng đăng ký | 9 |
| Gói Windows: giải nén ZIP, runtime, nội dung biên dịch và dữ liệu riêng | 10 |
| TuSpace.sln: cấu hình IDE, build Debug, profile, frontend/API và quyền tài khoản | 16 |
| Khởi tạo 3D trước phản hồi API, chuyển động tự động và áp dụng cấu hình muộn | 12 |
| **Tổng cộng** | **423** |

Đã kiểm tra thêm: frontend không chứa chuỗi API key hoặc dữ liệu cửa hàng cũ; bộ quét NuGet không báo package dễ bị tấn công; gói ZIP hiện tại không chứa `App_Data`, key ring, `.env`, database, node_modules hoặc thư mục QA.

## Tài khoản thực tế

Đã tạo tài khoản chủ `quoctu003` theo yêu cầu của Tú. Mật khẩu được băm có salt, không được ghi trong mã nguồn hoặc tài liệu. Lần kiểm tra trước đã đăng nhập vào dữ liệu thực tế trả HTTP 200 và `isSiteOwner=true`. Lần này kiểm tra đọc xác nhận đúng tài khoản chủ đang hoạt động và cấu hình Gemini mã hóa còn nguyên; toàn bộ kiểm thử ghi dữ liệu vào database tạm riêng. API sửa CV chỉ nhận AccountId của chủ website.

Admin khóa người dùng sẽ đổi security stamp, vô hiệu phiên cũ và ngăn đăng nhập mới; không thể khóa chủ website. Quyền này không tự cấp quyền đọc ghi chú, file hay lịch sử AI riêng của người khác.

## Giao diện và tương tác

Trang chủ tích hợp giao diện Portfolio 3D Motion Plus Magic do chủ cung cấp: bài/xúc xắc, cực quang, bốn mùa, cửa sổ dự án, ảnh và nội dung CV. Bộ hiệu ứng, CSS và font chạy từ máy chủ, không cần CDN. Chủ sửa thẻ dự án, nhóm kỹ năng, hành trình và lựa chọn mùa trong trang admin; bản CV để in cũng dùng nội dung mới. Không tạo thông tin học vấn/nghề nghiệp giả. Chủ tự bổ sung nội dung thực trong **Trang cá nhân & CV**.

DOM mô phỏng xác nhận ứng dụng khởi động, lưu/mở nhạc, giữ trình phát khi chuyển mục, chatbot và lịch sử, lưu trả lời thành ghi chú, gửi tin, CV, admin và giữ bản nháp khi cập nhật giao diện. Kiểm tra riêng xác nhận bản nháp của khách A không xuất hiện ở khung trả lời khách B. SSE rảnh gửi comment heartbeat, không kích hoạt render mỗi 20 giây.

Chưa xác minh trực quan bằng trình duyệt: quyền truy cập trình duyệt tự động trước đó bị từ chối và không được vòng qua. DOM mô phỏng không xác nhận bố cục, hiệu ứng hay phát âm thanh. CSS có responsive và reduced motion; cần xem thực tế trên thiết bị của Tú.

## Các dịch vụ bên ngoài

Gemini đã được kiểm tra tạo phản hồi thật trước đó, model `gemini-3.5-flash-lite`; khóa vẫn tồn tại ở lưu trữ mã hóa của chủ. Chưa gọi lại nội dung cá nhân trong lần kiểm tra này. Người dùng khác kết nối khóa riêng, không dùng khóa của chủ website.

Spotify/YouTube dùng iframe chính thức, có kiểm tra URL và giữ trình phát qua các mục. Chưa kiểm tra nghe phát thật hoặc đăng nhập dịch vụ.

Facebook, Instagram, Zalo OA, Telegram và TikTok đã qua kiểm tra payload webhook có chữ ký và chống trùng. **Chưa nghiệm thu gửi/nhận đầu cuối bằng tài khoản thật**, vì còn cần ứng dụng được duyệt và token hợp lệ. Hiện gửi văn bản. Facebook/Instagram đã có luồng OAuth, chọn tài khoản, webhook chung và đồng bộ lô gần nhất; Instagram có gia hạn token còn hiệu lực. Chưa có OAuth/gia hạn/lấy lịch sử Zalo, Telegram, TikTok hoặc upload file qua nền tảng.

## Triển khai

Đã tạo một gói phát hành hiện tại `outputs/TuSpace.zip` cho Windows x64 kèm .NET/ASP.NET Core 10.0.15. ZIP đã được giải nén và chạy bằng executable đi kèm, không dùng SDK. Toàn bộ tài nguyên giao diện trong ZIP khớp mã nguồn, DLL và launcher khớp bản publish. Docker Compose + Caddy và sao lưu/khôi phục dùng cùng mã nguồn cho Linux. Bản Production .NET chạy thật trong môi trường kiểm tra, cookie Secure và proxy được chỉ định rõ. Máy chưa có Docker, chưa có tên miền/VPS được cung cấp nên **chưa chạy container hoặc triển khai Internet**. Xem [hướng dẫn](../deployment/README.md).

Kiểm kê mới không còn hai bản sao lưu riêng đã xuất ngày 03–04/12 trong `backups/`. Dữ liệu đang dùng vẫn nằm nguyên tại `server/App_Data`. Khi thực sự chuyển hosting, dừng app và xuất một bản sao lưu mới bằng `deployment/Export-LocalData.ps1`, chuyển riêng tư lên máy chủ; không đưa vào Git hay gói công khai.

## Một bản dự án hiện tại

Solution, lệnh chạy và CI cùng dùng `TuInbox/server/TuInbox.csproj`. Kiểm kê không còn thư mục `T:\\Cá Nhân\\Tu-LuuTruCu-20261203`, publish trước hoặc hai gói sao lưu cũ. Các thư mục QA hiện có là dữ liệu tạm do kiểm thử mới sinh ra, không được đóng gói. Lệnh xuất bản chỉ thay bản hiện tại, không lưu thêm phiên bản trước. `server/App_Data` và lịch sử Git được giữ nguyên.

## Trang chủ và hộp thư cập nhật

Trang công khai đã gỡ chọn mùa và công tắc nền. Bốn mùa/tự đổi mùa nằm trong editor chỉ dành cho chủ website. Một canvas, tối đa 1,5 triệu backing pixel, tối đa 30 FPS desktop/24 FPS chế độ nhẹ, 10 hoặc 5 vật thể CSS. Vòng vẽ bị hủy khi tab ẩn; tùy chọn giảm chuyển động hệ điều hành được áp dụng tự động. Kiểm thử vòng đời xác nhận giới hạn, không thay cho đo FPS hoặc xem bằng trình duyệt thật.

Cấp quyền dùng state ngẫu nhiên có hạn 10 phút, cookie Secure/HttpOnly/Lax, gắn tài khoản/không gian và dùng một lần. App Secret mã hóa; client chỉ nhận danh sách tài khoản. Facebook lấy Page token từ quyền dài hạn. Instagram đổi token dài hạn, gia hạn gần hết hạn bằng tác vụ mỗi 6 giờ và cập nhật có điều kiện để không khôi phục token đã ngắt. Schema 005 thêm cột thời hạn token và thời gian đồng bộ, không thay dữ liệu tài khoản.

Lô lịch sử tối đa 20 hội thoại × 20 tin, giữ chiều và thời gian gốc, chống trùng với webhook/gửi trên web, không mở lại hội thoại khi chỉ thêm tin cũ. SSE gửi heartbeat ngay khi kết nối; client làm mới sau khi đăng ký/nối lại, quay lại tab và mỗi 45 giây. Bản nháp admin không bị xóa bởi sự kiện hộp thư. Chưa có App ID/quyền cấp cho ứng dụng hoặc tài khoản mạng xã hội thật được cung cấp nên chưa nghiệm thu đầu cuối.

## Trước khi mở cho nhiều người

Xác minh cấu hình trên hosting thật, sao lưu/khôi phục, tên miền HTTPS và kênh thật. Email hiện chưa được xác minh và chưa có gửi mail; quên mật khẩu dùng mã khôi phục. SQLite phù hợp một máy chủ với volume bền vững; cần đánh giá tải và nâng cấp hàng đợi/lưu trữ khi quy mô tăng.

## Chế độ dữ liệu thật

Đã gỡ chế độ trình duyệt dùng demo, không còn URL vào mẫu, tài khoản mẫu hay cơ chế giả gửi tin. Khi backend lỗi, ứng dụng báo lỗi thay vì nạp localStorage. `demo.json` và snapshot hồ sơ cũ không còn trong thư mục phục vụ hoặc gói ZIP. Các dữ liệu dùng cho test chỉ ở `tests/fixtures`. Endpoint tạo dữ liệu thử chỉ mở khi Development và cờ kiểm thử được bật rõ; Production luôn tắt. Không gian mới của người dùng không có kênh giả.

Kiểm tra tài khoản trên database thực tế xác nhận `quoctu003` đăng nhập được, còn quyền chủ website, còn cấu hình Gemini và không hiển thị kênh thử nghiệm cũ. **Hiện chưa có tài khoản mạng xã hội thật nào được liên kết** trong dữ liệu của chủ website; cần thực hiện tại Kênh kết nối sau khi có quyền API và HTTPS.

## Luồng liên hệ đã nghiệm thu

Đã kiểm tra trên máy chủ .NET + SQLite thật: khách gửi form → hội thoại Website được tạo ở hộp thư chủ → chủ trả lời bằng API → phiên khách đọc được câu trả lời. Kiểm tra gửi trùng, khách nhắn lại sau khi xử lý, tắt liên hệ, quyền shop khác, phiên khách khác và việc không lộ ghi chú nội bộ đều đạt. Phản hồi trên trang chủ được lấy lại sau vài giây; không gửi email thay cho khách.

## Kiểm tra tài khoản nền tảng

Đã có thao tác kiểm tra Telegram (`getMe`, `getWebhookInfo`), đọc danh tính token Facebook/Instagram và đối chiếu ID. Zalo/TikTok hiện báo rõ chưa xác minh token qua API. Ngắt liên kết gỡ bí mật và chặn kênh, không xóa hội thoại. Các thao tác này chưa được thử với token thật; kiểm thử hiện xác nhận thiếu token không bị báo thành công và ngắt kết nối gỡ cấu hình.

## Tùy chỉnh và khởi chạy thống nhất

Admin có form lưu tên ứng dụng, màu giao diện, thông báo, mức hiệu ứng và mở/đóng đăng ký. API kiểm tra quyền chủ, CSRF, kiểu dữ liệu và danh sách giá trị cho phép. Đăng ký đóng vẫn cho tài khoản hiện có đăng nhập. Thông báo dùng textContent, không chạy HTML; tên ứng dụng và bảng màu áp dụng ngay. Cài đặt giữ sau khởi động lại. Tài khoản mới không tự có quyền quản trị website.

**TuSpace.sln là điểm mở và chạy duy nhất** theo yêu cầu mới của chủ. Solution có một dự án TuSpace; đã bỏ cả hai BAT gốc và launcher Start-TuSpace.ps1. Một profile TuSpace trong Properties/launchSettings.json dùng Development, mở trang chủ localhost:5188; VS Code có cấu hình projectPath và defaultSolution trỏ cùng solution. Đã build Debug và Release thành công, không có cảnh báo hoặc lỗi; chạy profile bằng CLI đã phục vụ trang chủ/app/CV, đăng ký tài khoản thường và dữ liệu riêng. Không tự động thao tác nút F5 trong IDE hoặc kiểm tra trình duyệt. Profile Publish Windows xuất cùng một dự án để triển khai; ZIP không có BAT hoặc cấu hình Development của IDE. CI từ xa chưa chạy trong phiên này.

Đã sửa khóa dữ liệu: lấy instance.lock trước migration, phục hồi tin đang gửi và mọi CLI sửa cấu hình. Kiểm thử hồi quy xác nhận phiên thứ hai dừng với mã thoát 1, phiên trước vẫn hoạt động, tin đang gửi không bị đổi thành lỗi và CLI không thể ghi đè Gemini khi app giữ khóa. CLI cũng dùng khóa này nên cần dừng app trước khi chạy lệnh quản trị.

Đối chiếu [chính sách hỗ trợ Microsoft](https://dotnet.microsoft.com/en-us/platform/support/policy) ngày 04/12/2026: bản phát hành dùng .NET 10 LTS patch 10.0.15. EF Core SQLite cũng là 10.0.15. Máy phát triển vẫn dùng runtime đã cài khi chạy từ mã nguồn; ZIP có runtime riêng. Kiểm tra `dotnet list package --vulnerable --include-transitive --format json` không báo package có lỗ hổng tại thời điểm kiểm tra, không phải bảo đảm tuyệt đối.

**Dọn tệp còn hạn chế:** cơ chế duyệt tự động từ chối thao tác xóa `outputs/TuSpace-server.zip` và `outputs/TuSpace-deploy-source.zip`, lý do “blocked by policy”. Hai gói sinh từ trước vẫn còn trên đĩa, không được launcher hay lệnh xuất bản mới sử dụng. Không thử vòng qua việc từ chối. Bản hiện hành là `outputs/TuSpace.zip`; các cache kiểm thử `.qa` được Git bỏ qua và không đóng gói.

## Nền 3D tự chạy ngay khi vào trang chủ

Khởi tạo cảnh ngay khi module trang chủ chạy, trước mọi yêu cầu hồ sơ/cài đặt. Bài, xúc xắc và nền tự chuyển động khi không có sự kiện chuột. Nếu API chậm hoặc lỗi, cảnh vẫn chạy; thông báo lỗi hồ sơ được hiển thị riêng. Cài đặt mùa/chất lượng tải về cập nhật cảnh hiện có, không nhân đôi vật thể hoặc vòng vẽ. Chất lượng nhẹ giảm còn 5 vật thể, thay đổi kích thước tiếp tục tuân theo giới hạn pixel. Tab ẩn dừng vẽ; chế độ giảm chuyển động của thiết bị chỉ vẽ lại một lần khi cấu hình đổi.

Kiểm thử mô phỏng xác nhận 45 kiểm tra vòng đời/ngân sách và 12 kiểm tra khởi tạo sớm với API đang chờ hoặc không hoạt động. CSS tính toán có card-spin/die-spin; điều này không thay cho kiểm tra hình ảnh và đo FPS trên thiết bị thật. Kiểm thử Portfolio/CV tiếp tục đạt; gói triển khai được cập nhật từ cùng mã nguồn của TuSpace.sln.
