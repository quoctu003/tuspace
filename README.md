# ✨ Tú Space 3D — Không gian cá nhân của Đỗ Quốc Tú (`@quoctu003`)

> **Phiên bản nâng cấp toàn diện:** Tích hợp **3-Pass Curl-Noise Spark Badge** (nghiên cứu từ [ThreeUI Spark Badge](https://threeui.com/backgrounds/spark-badge)), **Three.js 3D Holographic Core**, **Tự động đổi giao diện theo 4 Mùa & 11 Ngày Lễ Việt Nam**, **Chế độ Sáng / Tối**, **Ảnh đại diện 3D & tùy biến khung quỹ đạo**, **Bàn trộn âm thanh tập trung Web Audio**, và **Hệ điều hành cá nhân 8 phân khu** (chạy song song cả bản **Web 3D trực tiếp `index.html` trên GitHub Pages** lẫn backend **C# ASP.NET Core .NET 10 `TuSpace.sln`**).

- 🌐 **Bản Web 3D chạy ngay (GitHub Pages / Trình duyệt):** Mở trực tiếp tệp `index.html` hoặc bật GitHub Pages tại `https://quoctu003.github.io/Tu/`
- ⚙️ **Bản Full-Stack Server C# (.NET 10 Razor Pages + Minimal API):** Mở `TuSpace.sln` trong Visual Studio 2026 (`TuSpace.Web`)
- 🚀 **Đẩy nhanh toàn bộ dự án từ máy tính lên GitHub:** Nhấp đúp `DAY_LEN_GITHUB.bat`

---

# Tú Space — Không gian của Đỗ Quốc Tú

Website C# dành cho một chủ sở hữu: hồ sơ công khai và bộ tiện ích riêng có đăng nhập. Phong cách tạp chí nghệ thuật, hồng phấn / xanh cobalt / đen. Tên và lời giới thiệu ban đầu là nội dung khởi đầu có thể chỉnh; không tự điền thành tích, liên hệ hay dự án chưa được xác nhận.

## 1. Mở bằng Visual Studio trên Windows

1. Giải nén ZIP vào thư mục, ví dụ `D:\TuSpace` (không chạy trực tiếp trong ZIP).
2. Cài **Visual Studio 2026 (18.0 trở lên)**, chọn workload **ASP.NET and web development**, kèm **.NET 10 SDK**. Nếu đang có VS 2022, cập nhật/cài VS 2026 song song để mở dự án net10.0. Không cần Node.js hay SQL Server.
3. Mở `TuSpace.sln`.
4. Mở **View → Terminal**. Vào thư mục chứa `TuSpace.Web.csproj`, ví dụ:

```powershell
cd D:\TuSpace\TuSpace.Web
```

5. Tạo tài khoản của chính bạn, trước khi chạy web:

```powershell
dotnet run --no-launch-profile -- --setup-owner
```

Nhập tên đăng nhập từ 3–60 ký tự, mật khẩu từ 12 ký tự rồi nhập lại. Mật khẩu không hiện khi gõ; chương trình chỉ lưu salt và mã băm PBKDF2, không lưu mật khẩu rõ. Không có tài khoản hay mật khẩu mặc định.

6. Tin cậy chứng chỉ phát triển của ASP.NET Core:

```powershell
dotnet dev-certs https --trust
```

7. Đặt `TuSpace.Web` làm Startup Project nếu cần. Chọn profile **TuSpace**, bấm **Ctrl+F5**. Trang công khai mở tại `https://localhost:7143`.
8. Bấm **Không gian riêng** ở chân trang hoặc mở `/Space`; đăng nhập bằng tài khoản vừa tạo.
9. Vào **Cài đặt → Hồ sơ công khai**, sửa tên, giới thiệu, email và đường dẫn. Bỏ trống liên hệ để không hiển thị.

Nếu dùng CLI thay vì Visual Studio:

```powershell
dotnet run
```

Profile có cả `https://localhost:7143` và `http://localhost:5143`. HTTP chỉ dành cho phát triển local; bản online cần HTTPS.

## 2. Các tiện ích đã triển khai

| Không gian | Chức năng |
|---|---|
| Trang công khai | Giới thiệu, quan điểm học tập, các dự án được chủ sở hữu bật công khai, liên hệ; responsive |
| Hôm nay | Công việc ưu tiên, thống kê từ dữ liệu thật, lịch tuần, ghi chú nhanh, Pomodoro 25 phút |
| Lịch & deadline | Lịch tháng, lịch học/sự kiện, lặp hàng tuần 1–16 tuần, deadline bài tập, trạng thái và ưu tiên công việc |
| Dự án & mục tiêu | Thêm/sửa/xóa, tiến độ, ngày mục tiêu, gắn công việc với dự án, tự tính tiến độ từ công việc |
| Kho ý tưởng | Ghi chú văn bản, liên kết, nhãn, tìm kiếm, gắn dự án, tải tệp riêng tối đa 20 MB/tệp |
| Nhịp sống | Đánh dấu thói quen từng ngày, chuỗi ngày liên tiếp, nhật ký và cảm xúc, nước/ngủ/bước chân do bạn nhập |
| Ví cá nhân | Thu/chi VND, lọc tháng, tổng thu/chi, chênh lệch trong tháng, nhóm chi, ngân sách tháng |
| Học cùng AI | Adapter Gemini hoặc OpenAI, 3 chế độ học, lưu câu trả lời thành ghi chú |
| Cài đặt | Hồ sơ công khai, đổi mật khẩu, xuất JSON, nhập JSON vào không gian trống |
| Tìm nhanh | Ctrl+K hoặc nút tìm kiếm để tìm trong các bản ghi riêng |

Tất cả bản ghi riêng được lưu qua máy chủ. Pomodoro chỉ chạy trong tab, không gửi thông báo khi đóng trình duyệt. Lịch học là lịch nội bộ, chưa đồng bộ Google Calendar. Thói quen mặc định theo ngày, sức khỏe là ghi chép thủ công. AI chưa tự đọc tài liệu đính kèm; bạn đưa nội dung cần hỏi vào ô chat. Mỗi câu hỏi AI được gửi độc lập; lịch sử hiển thị chỉ ở bộ nhớ tab, muốn giữ hãy lưu thành ghi chú. Không có câu trả lời AI giả khi chưa cấu hình.

## 3. Bật trợ lý AI

API key thuộc tài khoản của bạn; chi phí và hạn mức theo nhà cung cấp. Không đưa key vào mã nguồn, GitHub hoặc trường hồ sơ công khai.

Trong Visual Studio, nhấp phải `TuSpace.Web` → **Manage User Secrets**. Ví dụ cấu hình Gemini:

```json
{
  "AI": {
    "Provider": "Gemini",
    "Model": "TEN_MODEL_HIEN_CO_TRONG_TAI_KHOAN_CUA_BAN",
    "ApiKey": "API_KEY_CUA_BAN"
  }
}
```

Hoặc OpenAI:

```json
{
  "AI": {
    "Provider": "OpenAI",
    "Model": "TEN_MODEL_HO_TRO_CHAT_COMPLETIONS",
    "ApiKey": "API_KEY_CUA_BAN"
  }
}
```

Tên model phải lấy từ dịch vụ hiện tại của bạn. Adapter OpenAI sử dụng Chat Completions; chọn model hỗ trợ endpoint này. Gemini sử dụng `v1beta/models/{model}:generateContent`. Khởi động lại ứng dụng sau khi cấu hình. Chỉ nội dung câu hỏi bạn chủ động gửi được chuyển đến nhà cung cấp. API key không trả xuống trình duyệt. Trang hiển thị câu trả lời dạng văn bản để tránh thực thi HTML từ AI.

Khi đưa lên máy chủ, dùng biến môi trường `AI__Provider`, `AI__Model`, `AI__ApiKey` thay cho User Secrets.

## 4. Công khai những gì?

- Khách chỉ thấy hồ sơ công khai và những **dự án bạn bật “Hiển thị dự án này trên trang công khai”**.
- Công khai một dự án gồm tiêu đề, mô tả, nhãn, trạng thái, liên kết. Đọc mô tả trước khi bật công khai.
- Công việc, ghi chú, tệp, nhật ký, sức khỏe, thói quen, thu chi và mục tiêu không xuất hiện trên trang công khai.
- Toàn bộ `/api/*` và trang `/Space` yêu cầu đăng nhập. Các thao tác ghi yêu cầu antiforgery token. Có giới hạn số lần đăng nhập và gửi AI.
- Đổi mật khẩu vô hiệu các phiên đăng nhập cũ. Nếu quên mật khẩu: dừng web, chạy lại lệnh `--setup-owner`, nhập `RESET` rồi đặt tài khoản mới. Dữ liệu tiện ích không bị xóa.

## 5. Dữ liệu và sao lưu

Ứng dụng này dùng **tệp JSON trên máy chủ**, không cần cài database. Thiết kế dành cho một chủ sở hữu và **một tiến trình ứng dụng**. Semaphore tuần tự hóa ghi dữ liệu, lưu qua tệp tạm rồi thay thế. Không chạy nhiều instance cùng dùng chung thư mục dữ liệu.

Trong thư mục `TuSpace.Web/App_Data`:

- `space.json`: hồ sơ và bản ghi.
- `uploads/`: tài liệu riêng, tên lưu nội bộ là mã ngẫu nhiên.
- `owner.json`: tài khoản và mã băm mật khẩu.
- `keys/`: khóa Data Protection dùng cho phiên đăng nhập.

`App_Data` nằm ngoài `wwwroot`, bị loại khỏi Git và gói mã nguồn. Bảo vệ quyền đọc thư mục này trên host, vì dữ liệu cá nhân lưu dưới dạng JSON và tệp gốc, chưa mã hóa tại nơi lưu. Có thể đặt `Storage__Path` đến thư mục riêng cố định ngoài thư mục publish.

**Sao lưu đầy đủ:** dừng ứng dụng, chép toàn bộ `App_Data` đến nơi riêng an toàn, sau đó chạy lại. Khi khôi phục, dừng web, sao lưu thư mục hiện tại trước rồi chép bản cũ vào vị trí dữ liệu. Giữ cả `keys` nếu muốn giữ khả năng giải mã phiên; có thể tạo lại tài khoản để vô hiệu phiên cũ.

**Xuất JSON trong Cài đặt:** bản tải chứa hồ sơ và các bản ghi, có dữ liệu riêng. Không chia sẻ công khai. Tệp đính kèm không nằm trong JSON. Nhập JSON chỉ hỗ trợ bản không có tài liệu đính kèm và không gian đang trống để tránh ghi đè. Nếu bản có tài liệu, dùng sao lưu `App_Data` đầy đủ ở trên. Chưa có trộn dữ liệu hoặc đồng bộ nhiều thiết bị offline.

## 6. Đưa website lên Internet

Gói này là ứng dụng ASP.NET Core thật, **không phải website HTML tĩnh**. Cần host chạy .NET 10 như Windows IIS với ASP.NET Core Hosting Bundle, Azure App Service cấu hình .NET 10, hoặc VPS chạy Kestrel sau reverse proxy.

```powershell
dotnet publish TuSpace.Web\TuSpace.Web.csproj -c Release -o publish
```

- Khởi tạo tài khoản và điền hồ sơ trước khi mở website ra Internet. Xem lại các dự án được đánh dấu công khai.
- Dùng HTTPS, `ASPNETCORE_ENVIRONMENT=Production`, một tiến trình; đặt `AllowedHosts` thành tên miền thực tế.
- Đặt `Storage__Path` vào thư mục bền vững ngoài thư mục deploy; cấp quyền đọc/ghi cho tiến trình ứng dụng. Chép dữ liệu từ máy phát triển nếu muốn chuyển dữ liệu có sẵn. Không để deploy mới làm mất thư mục này.
- Đặt key AI qua secret/env của host. `dotnet publish` không đóng gói dữ liệu App_Data hay API key.
- Khi chạy sau reverse proxy, cấu hình Forwarded Headers chỉ tin proxy của chính bạn để Kestrel nhận HTTPS chính xác; không bật tin mọi proxy. Tránh vòng chuyển hướng HTTPS. Với IIS dùng ASP.NET Core Module; với Azure theo cấu hình nền tảng.
- Website cần host .NET riêng để chạy online. Bản xem trước trong môi trường tạo dự án chỉ phục vụ kiểm tra, không phải dịch vụ host C# lâu dài.

## 7. Kiểm tra dự án

```powershell
dotnet build TuSpace.sln -c Release
```

Có bộ kiểm tra tích hợp bằng Python stdlib tại `tests/smoke_test.py`. Chạy trên instance Development và tài khoản **dành riêng cho test**, vì bài test tạo và xóa bản ghi thử. Không chạy trên dữ liệu đang dùng. Khởi chạy test instance với `Storage__Path` trỏ tới thư mục test riêng, tạo owner trong đúng thư mục đó, rồi đặt các biến:

```powershell
$env:TUSPACE_TEST_URL="http://localhost:5143"
$env:TUSPACE_TEST_USER="ten_tai_khoan_test"
$env:TUSPACE_TEST_PASSWORD="mat_khau_test"
python tests\smoke_test.py
```

Bộ kiểm tra xác nhận đăng nhập, chặn truy cập khách, antiforgery, kiểm tra ngày/tiền/URL, lưu công việc, dự án công khai/riêng tư, mã hóa đầu ra HTML, upload/download riêng, export, chặn nhập đè dữ liệu và xóa liên kết dự án.

## 8. Cấu trúc để chỉnh sửa

- `Program.cs`: cấu hình web, đăng nhập, rate limit và API riêng.
- `Models/SpaceData.cs`: cấu trúc bản ghi và quy tắc kiểm tra.
- `Services/SpaceStore.cs`: lưu JSON an toàn trong một tiến trình.
- `Services/OwnerAccount.cs`: tạo tài khoản và xác minh mật khẩu.
- `Services/AiService.cs`: adapter gọi AI.
- `Pages/Index.cshtml`: trang công khai render bằng Razor.
- `Pages/Space.cshtml`: khung khu làm việc riêng.
- `wwwroot/js/space.js`: các màn hình và thao tác trong khu riêng.
- `wwwroot/css/site.css`: bố cục responsive và bảng màu.
- `wwwroot/art/curiosity.svg`: tranh vector gốc của website.

ASP.NET Core Razor Pages được chọn để giữ bộ khung C# đơn giản, dễ sửa trong Visual Studio và không cần npm. JavaScript xử lý tương tác trình duyệt; dữ liệu và quyền truy cập nằm ở C#. Bộ khung không dùng React hoặc thay C# bằng một bản mô phỏng giao diện.

## 9. Tài liệu đã tham khảo

Ý tưởng chỉ học nguyên tắc, không sao chép giao diện hoặc mã nguồn của tác giả:

- https://brittanychiang.com — kể chuyện nghề nghiệp và dự án có cấu trúc.
- https://maggieappleton.com — tổ chức ý tưởng và ghi chú theo một digital garden.
- https://www.taniarascia.com — phân nhóm kiến thức, dự án và cá tính tác giả.
- https://bruno-simon.com — biến cá tính thành trải nghiệm tương tác.
- https://learn.microsoft.com/en-us/aspnet/core/razor-pages/?view=aspnetcore-10.0
- https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie?view=aspnetcore-10.0
- https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0
- https://learn.microsoft.com/en-us/dotnet/core/install/windows

Hướng phát triển tiếp có thể gồm SQL/EF Core khi tăng quy mô, xác thực hai bước, nhắc lịch phía máy chủ và đồng bộ lịch ngoài. Các tính năng này chưa được thể hiện là đã có trong bản hiện tại.
