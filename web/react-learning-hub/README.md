# React Learning Hub

Website tĩnh tiếng Việt để học ReactJS theo lộ trình từ nền tảng đến thực hành, kèm quy tắc thiết kế UI/UX và chuyên mục Material UI (MUI).

## Chạy website

1. Giải nén thư mục `react-learning-hub`.
2. Mở file `index.html` bằng trình duyệt hiện đại.
3. Không cần cài Node.js, không cần build hoặc chạy server.

Có thể dùng VS Code + Live Server để phục vụ website qua localhost trong lúc chỉnh sửa.

## Cấu trúc

- `index.html`: khung trang và metadata.
- `styles.css`: giao diện responsive, light/dark mode.
- `content.js`: nội dung 20 chương học, ví dụ và liên kết tài liệu chính thức.
- `app.js`: điều hướng, tìm kiếm, tiến độ học, quiz, sao chép code và lưu trạng thái bằng localStorage.

## Tính năng

- 20 chương theo nhóm chủ đề.
- Tìm kiếm bài học (Ctrl/Cmd + K).
- Điều hướng chương, bài trước/bài tiếp theo.
- Đánh dấu hoàn thành và lưu tiến độ trong localStorage.
- Chế độ sáng/tối.
- Ví dụ code có nút sao chép.
- Quiz tự chấm trong các bài phù hợp.
- Responsive cho desktop, tablet và mobile.

## Lưu ý nội dung

Các API/framework trong hệ sinh thái React và MUI có thể thay đổi theo phiên bản. Khi bắt đầu dự án thật, hãy kiểm tra tài liệu chính thức và peer dependency của phiên bản package đang cài. Trang này là tài liệu hướng dẫn học tập, không thay thế API reference.
