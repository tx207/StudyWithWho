# SQL / PostgreSQL Field Guide

Website tĩnh bằng HTML, CSS và JavaScript thuần. Không yêu cầu backend, package manager hay build step.

## Chạy local

Mở trực tiếp `index.html` bằng trình duyệt. Hoặc chạy một static server trong thư mục này:

```bash
python3 -m http.server 8000
```

Sau đó truy cập `http://localhost:8000`.

## Triển khai

Có thể upload nguyên thư mục lên bất kỳ static hosting nào hỗ trợ HTML tĩnh (ví dụ GitHub Pages, Cloudflare Pages hoặc Netlify). Không cần cấu hình biến môi trường.

## Tính năng

- Responsive cho desktop, tablet và mobile.
- Mục lục cố định, trạng thái chương hiện tại khi cuộn.
- Tìm nhanh chủ đề trong mục lục.
- Nút copy cho các đoạn SQL/shell.
- Checklist production có thanh tiến độ (trạng thái chỉ giữ trong phiên trang hiện tại).

## Phạm vi nội dung

SQL căn bản, PostgreSQL, thiết kế schema, normalization, constraints, index, EXPLAIN, transaction isolation, locking, backup/restore, monitoring, migration, security và production readiness.

Nội dung là tài liệu học tập tổng quát. Khi triển khai thực tế, đối chiếu tài liệu PostgreSQL theo đúng phiên bản và cấu hình đang sử dụng.
