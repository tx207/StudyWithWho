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
- Học song song SQL/PostgreSQL ⇄ Prisma/Node.js: mỗi chương SQL (cú pháp, PostgreSQL riêng, thiết kế, toàn vẹn, hiệu năng, transaction) có khối “Song song” Prisma/Node.js tương ứng; chương Prisma ORM (Prisma 7 + PostgreSQL) là bản đầy đủ — cài đặt từ đầu, schema, migration, Prisma Client CRUD/phân trang/thống kê, mục tra cứu syntax Prisma Client cho Node.js (`select`/`include`/`omit`, `where`, nested write, `aggregate`/`groupBy`, mẫu Express), `$transaction`, raw SQL, seed, Prisma Studio và mã lỗi thường gặp.

## Phạm vi nội dung

Syntax SQL cốt lõi và syntax riêng của PostgreSQL, thiết kế schema, normalization, constraints, index, EXPLAIN, transaction isolation, locking — học song song với Prisma ORM cho Node.js trong từng chương (schema, migrate, Prisma Client/syntax, seed, raw SQL) — cùng backup/restore, monitoring, migration, security và production readiness.

Nội dung là tài liệu học tập tổng quát. Khi triển khai thực tế, đối chiếu tài liệu PostgreSQL theo đúng phiên bản và cấu hình đang sử dụng.
