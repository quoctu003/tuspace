# Phạm vi sản phẩm

Tú Space là website cá nhân của Đỗ Quốc Tú, kèm không gian làm việc cho người đăng ký. Thiết kế tập trung vào các luồng hằng ngày: xem việc cần làm, trả lời khách, ghi chú, tìm lại tài liệu và dành thời gian tập trung.

Trang công khai gồm giới thiệu và CV do chủ website sửa. Khu người dùng gồm hộp thư chung theo shop và dữ liệu cá nhân theo tài khoản. Không tự đưa dữ liệu riêng lên CV.

Các phần đã làm được liệt kê trong README. Nguồn tham khảo cho các quyết định thiết kế: [Chatwoot Shared Inbox](https://www.chatwoot.com/features/shared-inbox) cho phân công, ghi chú nội bộ và trạng thái; [Notion Projects](https://www.notion.com/product/projects) cho cách tập hợp tài liệu và công việc. Mã nguồn và thiết kế trong dự án được xây riêng.

## Các bước tiếp theo trước khi dùng rộng rãi

1. Chủ website đăng nhập tài khoản đã thiết lập và bổ sung thông tin CV thật.
2. Triển khai máy chủ HTTPS và kiểm tra sao lưu/khôi phục.
3. Kết nối, nghiệm thu từng kênh thật bằng tài khoản của bạn sau khi ứng dụng nền tảng được duyệt. Facebook/Instagram đã có luồng cấp quyền; Instagram có gia hạn token.
4. Bổ sung xác minh email khi có dịch vụ gửi mail; mã khôi phục, quota tệp, migration SQLite và cấp quyền Facebook/Instagram đã có.
5. Khi cần: nâng cấp lưu trữ từ SQLite theo quy mô, hàng đợi gửi tin, quản lý SLA, tệp chat đa phương tiện và thông báo nền.

Phần nhạc sử dụng [Spotify Embeds](https://developer.spotify.com/documentation/embeds) và [YouTube Player](https://developers.google.com/youtube/player_parameters). Không tải nhạc và không cam kết phát đầy đủ nếu nền tảng giới hạn.

Chatbot hướng dẫn dùng bộ kiến thức Tú Space gồm 16 chủ đề. Bộ kiến thức và tài nguyên phát hành không chứa dữ liệu bán hàng từ dự án nhập. Không nạp lại dữ liệu cửa hàng cũ khi phát hành.
