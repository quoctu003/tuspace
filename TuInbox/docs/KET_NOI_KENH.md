# Cẩm Nang Liên Kết Đa Kênh Thực Tế (Nhận & Trả Lời Mọi Tin Nhắn)

Tài liệu này giải thích rõ cơ chế bảo mật thực tế của các nền tảng mạng xã hội (giống hệt cách **Pancake, Sapo, Haravan, ManyChat, Chatwoot** vận hành) và hướng dẫn từng bước để bạn gắn tài khoản **1 lần duy nhất**, tự động kéo tin nhắn về **Hộp thư Tú Space** và trả lời lại ngay cả khi đang chạy trên `http://localhost:5188`!

---

## 1. Tại sao KHÔNG ĐƯỢC đăng nhập bằng Tài khoản + Mật khẩu cá nhân?

Meta (Facebook/Instagram), Zalo, TikTok và Telegram **cấm tuyệt đối** máy chủ web bên thứ ba đăng nhập tự động bằng `Tài khoản + Mật khẩu` hoặc lấy Cookie trình duyệt:
- Nếu dùng công cụ giả lập đăng nhập mật khẩu cá nhân, hệ thống chống gian lận của Facebook/Zalo sẽ lập tức khóa tài khoản (**Checkpoint 956 / Khóa 2FA / Vô hiệu hóa vĩnh viễn**).
- Hơn nữa, Facebook cá nhân thường không mở API nhắn tin cho bất kỳ phần mềm nào trên thế giới. Mọi phần mềm quản lý chat chuyên nghiệp đều kết nối qua **Token chính thức / OAuth** với **Facebook Fanpage, Instagram Professional (Creator/Business), Telegram Bot, Zalo OA, TikTok Business** — vừa an toàn 100% không bao giờ khóa nick, vừa cho phép **kéo toàn bộ hội thoại & trả lời lại trực tiếp**.

---

## 2. Cách kết nối từng kênh dễ nhất (Làm 1 lần — Tự động kéo & trả lời tin nhắn)

### Cách A: Facebook Fanpage & Instagram Professional (Chạy ngay trên Localhost, có Token Vĩnh Viễn!)
Ngay cả khi lần đầu mở Meta hiện bảng **"Register as a Facebook developer to get started"**, bạn chỉ mất đúng **60 giây** làm 1 lần duy nhất:

1. **Đăng ký Developer lần đầu (miễn phí)**: Mở `https://developers.facebook.com/apps/` → bấm nút xanh **Register** trên hộp thoại và xác minh SĐT/Email của bạn.
2. **Tạo 1 App cá nhân (20 giây)**: Bấm **Create App (Tạo ứng dụng)** → chọn **Other (Khác)** → chọn loại **Business (Doanh nghiệp)** → đặt tên bất kỳ (ví dụ `TuSpace`) → bấm **Create App**.
3. **Lấy mã kết nối Fanpage**:
   - Mở `https://developers.facebook.com/tools/explorer/` (**Graph API Explorer**).
   - Ở cột phải mục **"Ứng dụng trên Meta"**, chọn `TuSpace` vừa tạo.
   - Ở ô **Permissions (Quyền)** bên dưới, thêm 3 quyền: `pages_show_list`, `pages_manage_metadata`, `pages_messaging` (nếu nối thêm Instagram Business thì thêm `instagram_business_basic`, `instagram_business_manage_messages`).
   - Bấm nút xanh **Generate Access Token** → cửa sổ Facebook hiện ra, bạn tích chọn **Fanpage** của mình rồi bấm Tiếp tục.
4. **Dán vào Tú Space & Biến thành Token Vĩnh Viễn**:
   - Vào `Tú Space → Kênh kết nối → Facebook Fanpage → Liên kết ngay`.
   - Dán mã `EAA...` vừa copy vào ô Token.
   - **Mẹo làm 1 lần dùng mãi mãi**: Mở tab *Meta App → App settings → Basic*, copy **App ID** và **App Secret** điền vào khung *"Đổi sang Token VĨNH VIỄN"* ngay bên dưới. Tú Space sẽ tự động nâng cấp mã 1 giờ thành **Page Token Vĩnh Viễn không bao giờ hết hạn**, tự kéo ngay **toàn bộ lịch sử lên tới 100 hội thoại × 50 tin nhắn**, và **tự động kiểm tra kéo tin mới ngầm mỗi 20 giây** ngay trên Localhost!

### Cách B: Telegram Bot (Nhanh nhất — 20 giây, không cần tên miền!)
1. Mở Telegram tìm **@BotFather** → gửi `/newbot` để tạo Bot (hoặc `/token` để lấy mã).
2. Copy **nguyên cả tin nhắn** của `@BotFather` dán vào `Tú Space → Kênh kết nối → Telegram`.
3. Hệ thống tự tách mã, tự kéo tin nhắn mới mỗi **7 giây** trên Localhost và cho phép bạn trả lời khách ngay trong `#inbox`! (Bạn có thể đặt link `t.me/TenBotCuaBan` lên Bio cá nhân để bạn bè/khách nhắn thẳng về Tú Space).

### Cách C: Nhận & Trả lời tin nhắn từ Bạn bè trên Facebook / TikTok / Instagram Cá nhân!
Vì các hãng không mở API cho nick cá nhân thường, giải pháp chuẩn nhất của các Creator hiện nay đã được tích hợp sẵn ngay trên góc trái dưới Trang chủ & CV của bạn:
- Đặt đường link **Tú Space** lên phần Tiểu sử (Bio) Facebook cá nhân, TikTok cá nhân và Instagram cá nhân của bạn.
- Khi bạn bè hoặc khách bấm vào nút nổi **`Tú Space AI`** ở góc trái dưới và chọn tab **`💬 Nhắn cho Tú`**, mọi tin nhắn sẽ **đổ thẳng vào Hộp thư (`#inbox`)** của tài khoản Admin `quoctu003` theo thời gian thực.
- Khi bạn gõ trả lời trong `#inbox`, tin trả lời của bạn **hiện trực tiếp ngay trên màn hình chat của người đó**!

### Cách D: Bật Webhook Đẩy Tin Tức Thời 0 Giây (Cho Zalo OA, TikTok Business & Server 24/7)
Khi bạn muốn máy chủ của Facebook, Instagram, Zalo OA, TikTok chủ động bắn tin về trong 0.1 giây mà không cần đợi chu kỳ quét:
1. Chạy miễn phí lệnh tạo đường hầm HTTPS trên máy tính:
   ```powershell
   cloudflared tunnel --url http://localhost:5188
   ```
   *(Hoặc đưa `TuSpace.zip` lên VPS có tên miền HTTPS riêng).*
2. Copy đường dẫn `https://....trycloudflare.com` dán vào nút **`Gắn tên miền HTTPS 1 chạm`** trong mục **Kênh kết nối**.
3. Copy **Webhook URL** & **Verify Token** hệ thống tạo sẵn dán vào trang quản trị Meta / Zalo OA / TikTok Business.
