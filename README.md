# StudyWithWho

Bộ sưu tập các trang web tự học viết bằng tiếng Việt, chạy hoàn toàn ở phía client (HTML/CSS/JavaScript tĩnh), không yêu cầu build hay backend.

## Các dự án con

Mỗi web có một **tên ngắn** để dễ nhắc và phân biệt (đây là tên hiển thị — tên thư mục giữ nguyên để không vỡ link; dashboard `website-hub` đọc tên này từ thẻ `<title>` của từng trang):

| Tên ngắn | Thư mục | Mô tả |
|----------|---------|-------|
| ☕ **JavaSpring** | `web/java` | Giáo trình Java Core và Java Backend Web: Spring Boot, REST API, SQL, JPA, Security, Testing và triển khai. |
| 🟨 **NodeAPI** | `web/backend-api(Nodejs)` | Lộ trình Backend & API bằng Node.js theo 5 giai đoạn: từ Login (Auth) tới Portal chạy thật — Shortener, Mini Shop/Flash Sale, Docker/deploy. |
| あ **KanjiMichi** | `web/kanjistudy` | Công cụ học Kanji theo JLPT, kèm đánh giá, viết tay và ngân hàng câu hỏi. |
| ⚛️ **ReactHub** | `web/react-learning-hub` | Học ReactJS từ nền tảng đến thực hành, kèm quy tắc UI/UX và chuyên mục Material UI (MUI). |
| 🗄️ **SQL Field Guide** | `web/sql-postgresql-learning-site` | Hướng dẫn SQL / PostgreSQL: schema, truy vấn, index, transaction, backup, monitoring, production readiness. |
| 🚀 **Website Hub** | `website-hub/` | Dashboard Python local quét các thư mục con có `index.html` và hiển thị danh sách có thể tìm kiếm. |

## Shortcut mở nhanh

- **`index.html` ở thư mục gốc** — trang shortcut mở đầu repo: kiểm tra trạng thái Website Hub, mở nhanh 5 dự án bằng phím `1`–`5`, tìm kiếm bằng phím `/`. Bookmark trang này, hoặc kéo link "WebHub" trong đó vào thanh dấu trang.
- **`start-webhub.bat`** (Windows) / **`start-webhub.sh`** (Linux/macOS) ở thư mục gốc — nhấp đúp/chạy 1 lệnh là khởi động Website Hub.
- **`StudyWithWho-WebHub.url`** (Windows) / **`StudyWithWho-WebHub.desktop`** (Linux) — file shortcut kéo ra Desktop để mở WebHub bằng 1 click (trên Linux cần bật "Allow Launching").

> Lưu ý: trang web không tự khởi động được tiến trình Python trên máy bạn (bảo mật trình duyệt). Hãy chạy `start-webhub.*` để bật WebHub trước, nút trên trang shortcut sẽ mở dashboard khi server đang chạy.

## Cách chạy

Mỗi dự án trong `web/` có thể mở trực tiếp file `index.html` bằng trình duyệt hiện đại, không cần cài đặt thêm.

Hoặc dùng `website-hub` để quản lý và mở tất cả các website con từ một bảng điều khiển local:

```bash
cd website-hub
python launcher.py --root ..
```

Dashboard mở tại `http://127.0.0.1:8765/`. Xem chi tiết tại [`website-hub/README.md`](website-hub/README.md).

## Lưu ý

Nội dung dùng để học tập và tham khảo. Khi triển khai dự án thực tế, hãy đối chiếu tài liệu chính xác theo phiên bản và cấu hình đang sử dụng.
