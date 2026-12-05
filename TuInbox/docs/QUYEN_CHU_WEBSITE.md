# Quyền chủ website

Tài khoản **quoctu003** đã được tạo trên máy của Tú theo yêu cầu. Đăng nhập tại `http://localhost:5188/app.html?auth=login` với mật khẩu đã chọn. Hệ thống băm mật khẩu bằng PBKDF2 có salt; không có mật khẩu văn bản thuần trong mã nguồn hoặc tài liệu.

Sau đăng nhập:

- **Trang cá nhân & CV**: sửa tên, ảnh, tiêu đề, giới thiệu, liên hệ, học vấn, kinh nghiệm, kỹ năng và dự án. Lưu để cập nhật trang chủ và bản CV. Trường trống được ẩn. Thêm/sửa/xóa thẻ dự án, nhóm kỹ năng, mức kỹ năng tự đánh giá và các mốc hành trình. Chọn mùa mặc định, đổi mùa tự động, chuyển động và việc nhận liên hệ website. Thống kê tự đếm số mục thật; không dùng số thành tích từ file mẫu. Chỉ nhập thông tin thật muốn công khai.
- **Quản trị website**: xem số tài khoản, không gian, hội thoại, kênh; kiểm tra môi trường/tên miền/Gemini; khóa hoặc mở người dùng. Không thể khóa chính chủ website.
- **Cài đặt**: đổi mật khẩu, tạo mã khôi phục dùng một lần, kết nối Gemini riêng và xuất dữ liệu.

Quyền chủ website được gắn với **AccountId**, không phải quyền chủ shop. Đăng ký một không gian mới không được quyền sửa CV hoặc quản trị website. API kiểm tra quyền ở máy chủ, không chỉ ẩn nút. Khóa người dùng thay đổi security stamp và vô hiệu các phiên cũ. Admin website không tự động được đọc ghi chú hay tài liệu riêng của người khác.

## Triển khai hoặc cài mới

Để giữ tài khoản và Gemini hiện tại, chuyển đầy đủ database, `site-private.json`, `keys/` và `files/` bằng hướng dẫn [triển khai](../deployment/README.md). Bản publish không chứa dữ liệu riêng.

Khi cài mới trên máy chủ, chạy:

```sh
dotnet TuInbox.dll --provision-owner
```

CLI hỏi tên đăng nhập, tên hiển thị và mật khẩu ẩn. Tên đăng nhập nhận chữ Latin, số, dấu chấm/gạch, 3–40 ký tự. Mật khẩu do admin chọn ít nhất 8 ký tự; tài khoản thường và thao tác đổi mật khẩu yêu cầu ít nhất 12 ký tự. Không có tài khoản admin mặc định khi lấy mã nguồn sang máy khác. CLI từ chối thay thế một chủ website có tên đăng nhập khác. Dừng ứng dụng trước khi chạy CLI chỉnh cấu hình.

API thiết lập qua localhost chỉ mở trong Development nếu chưa có chủ, và đã đóng ở bản trên máy của Tú. Production luôn tắt API này. Khôi phục tài khoản bằng mã dự phòng hoặc CLI quản trị tại máy chủ; không gửi mật khẩu vào ticket hay commit Git.

Ảnh và nội dung CV được giữ khi cập nhật giao diện. Phần dự án mặc định giới thiệu chính ứng dụng Tú Space, không phải dự án minh họa khác; bạn có thể sửa hoặc xóa mục đó trong trình chỉnh sửa.

## Tùy chỉnh chung và người dùng khác

Trong **Quản trị website → Giao diện & quyền truy cập**, chủ sửa tên ứng dụng, chọn ba bảng màu có sẵn, thông báo văn bản công khai, chất lượng hiệu ứng tự điều chỉnh hoặc nhẹ và trạng thái đăng ký. Cài đặt lưu trên máy chủ, giữ sau khởi động lại. Đóng đăng ký được kiểm tra tại API, người đã có tài khoản vẫn đăng nhập được. Không có lựa chọn cấp quyền admin trong biểu mẫu đăng ký.

Các nút bốn mùa nằm trong **Trang cá nhân & CV**, không nằm trên trang chủ công khai. Nền chạy tự động, dừng vẽ khi tab bị ẩn, tự giảm hiệu ứng theo thiết bị và tuân theo chế độ giảm chuyển động của hệ điều hành.
