# Thiết kế và phạm vi xác minh

## Hướng đã chốt theo lựa chọn của chủ sở hữu

- Công khai hồ sơ để mọi người tìm hiểu; tiện ích chỉ chủ sở hữu dùng.
- Nội dung tập trung hành trình học AI và khoa học dữ liệu, đồng thời có chỗ thể hiện nhiều khía cạnh cá nhân.
- Hồng phấn `#F3BED2`, xanh cobalt `#2349ED`, đen `#202023`, nền giấy `#F8F5EF`.
- Trang công khai mang cách trình bày tạp chí; khu riêng ưu tiên thao tác và khả năng đọc.
- Tranh hoa và quỹ đạo là SVG được viết cho dự án. Biểu tượng được bổ sung phông DejaVu cục bộ để không phụ thuộc kết nối ngoài.

## Kiến trúc

ASP.NET Core Razor Pages + C# (.NET 10), JavaScript thuần cho tương tác và CSS responsive. Không cần npm, SQL Server hoặc dịch vụ ngoài để chạy các tiện ích cơ bản. API AI là tùy chọn. Các trang công khai render từ C#; mọi API dữ liệu riêng yêu cầu cookie đăng nhập. Dữ liệu lưu JSON phía máy chủ, dành cho một owner/một process, có ghi tuần tự và thay tệp tạm.

## Xác minh

- `dotnet build TuSpace.sln -c Release`: thành công, không cảnh báo hoặc lỗi.
- Bộ kiểm tra tích hợp chạy với máy chủ ASP.NET Core thật và thư mục dữ liệu thử độc lập. Kết quả chi tiết ở `KET_QUA_KIEM_TRA.txt`.
- Trang công khai đã được kiểm tra trực tiếp trên trình duyệt desktop.
- Khu tiện ích đã kiểm tra rendering/tương tác bằng fixture riêng chứa dữ liệu mẫu, không dùng dữ liệu cá nhân và không bỏ qua đăng nhập của ứng dụng thật. Fixture không có trong gói giao.
- Các luồng UI đã xem: thêm công việc; hoàn thành việc và tiến độ dự án; kho ghi chú; lịch tháng 42 ô; tìm nhanh; tổng hợp thu chi 2.000.000 − 120.000 = 1.880.000 VND; thói quen, nhật ký, sức khỏe; AI báo chưa cấu hình.
- `node --check` kiểm tra cú pháp JavaScript. Chưa có bài kiểm tra trình duyệt tự động toàn bộ và chưa xác minh bằng thiết bị điện thoại thật; giao diện đã có breakpoint responsive và hỗ trợ giảm chuyển động.
- Chưa gọi AI thật vì chưa có key/model của chủ sở hữu. Cần kiểm tra kết nối với tài khoản sau khi cấu hình.
- Chưa triển khai lên host Internet; publish cần .NET host. Không có tài khoản, key, bản ghi thử hoặc dữ liệu App_Data trong gói mã nguồn.

## Quyết định nội dung

Tên “Đỗ Quốc Tú” là tên khởi đầu dựa trên ngữ cảnh và có thể sửa. Các đoạn giới thiệu là nội dung đề xuất, không phải thành tích hay lý lịch đã được xác minh. Không bịa email, ảnh cá nhân, trường học hoặc dự án đã hoàn thành. Trang dự án có trạng thái trống cho đến khi chủ sở hữu thêm nội dung.

## Tham khảo

Brittany Chiang, Maggie Appleton, Tania Rascia, Bruno Simon; tài liệu ASP.NET Core của Microsoft. Danh sách URL trong README. Học cách tổ chức nội dung, sự rõ ràng và trải nghiệm có cá tính; giao diện và mã nguồn được viết mới cho dự án.
