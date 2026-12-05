# Chatbot Tú Space

`knowledge.json` chỉ chứa hướng dẫn các chức năng Tú Space đang có. Dữ liệu sản phẩm, đơn hàng, chính sách và thương hiệu từ dự án sao chép đã được thay thế. Máy chủ dùng `KnowledgeService.cs` để truy xuất nội dung này; không khởi động gói storefront cũ. Gemini là kết nối độc lập, dùng khóa lưu mã hóa phía máy chủ.
