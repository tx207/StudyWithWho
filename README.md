# StudyWithWho

Bộ sưu tập các trang web tự học viết bằng tiếng Việt, chạy hoàn toàn ở phía client (HTML/CSS/JavaScript tĩnh), không yêu cầu build hay backend.

## Các dự án con

| Dự án | Mô tả |
|-------|-------|
| `web/java` | Giáo trình Java Core và Java Backend Web: Spring Boot, REST API, SQL, JPA, Security, Testing và triển khai. |
| `web/kanjistudy` | Công cụ học Kanji theo JLPT, kèm đánh giá, viết tay và ngân hàng câu hỏi. |
| `web/react-learning-hub` | Học ReactJS từ nền tảng đến thực hành, kèm quy tắc UI/UX và chuyên mục Material UI (MUI). |
| `web/sql-postgresql-learning-site` | Hướng dẫn SQL / PostgreSQL: schema, truy vấn, index, transaction, backup, monitoring, production readiness. |
| `website-hub/` | Dashboard Python local quét các thư mục con có `index.html` và hiển thị danh sách có thể tìm kiếm. |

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
