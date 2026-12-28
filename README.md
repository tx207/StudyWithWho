# StudyWithWho

Bộ sưu tập các trang web tự học viết bằng tiếng Việt, chạy hoàn toàn ở phía client (HTML/CSS/JavaScript tĩnh), không yêu cầu build hay server.

## Các dự án con

Mỗi web có một **tên ngắn** để dễ nhắc và phân biệt (đây là tên hiển thị — tên thư mục giữ nguyên để không vỡ link):

| Tên ngắn | Thư mục | Mô tả |
|----------|---------|-------|
| 🚀 **WebHub** | `index.html` (gốc repo) | Trang chủ tĩnh mở thẳng khi vào repo: tìm kiếm, lọc chuyên mục, ghim web hay dùng, phím `1`–`5` mở nhanh. |
| ☕ **JavaSpring** | `web/java` | Giáo trình Java Core và Java Backend Web: Spring Boot, REST API, SQL, JPA, Security, Testing và triển khai. |
| 🟨 **NodeAPI** | `web/backend-api(Nodejs)` | Lộ trình Backend & API bằng Node.js theo 5 giai đoạn: từ Login (Auth) tới Portal chạy thật — Shortener, Mini Shop/Flash Sale, Docker/deploy. |
| 🧪 **NodeAPI Lab ×5** | `web/backend-api(Nodejs)/lab` | Web phụ thực hành theo từng giai đoạn của NodeAPI — Auth, Shortener, Mini Shop, Deploy, Portal: băm mật khẩu, base62, transaction, Dockerfile, cache-aside. Có link trong từng chặng của lộ trình. |
| あ **KanjiMichi** | `web/kanjistudy` | Công cụ học Kanji theo JLPT, kèm đánh giá, viết tay và ngân hàng câu hỏi. |
| ⚛️ **ReactHub** | `web/react-learning-hub` | Học ReactJS từ nền tảng đến thực hành, kèm quy tắc UI/UX và chuyên mục Material UI (MUI). |
| 🗄️ **SQL Field Guide** | `web/sql-postgresql-learning-site` | Hướng dẫn SQL / PostgreSQL và Prisma ORM: schema, truy vấn, index, transaction, Prisma Client/migration, backup, monitoring, production readiness. |

## Cách chạy

Mở file `index.html` ở thư mục gốc bằng trình duyệt hiện đại là vào thẳng WebHub, không cần cài đặt hay bật server nào. Các dự án con cũng mở trực tiếp file `index.html` của chúng.

Riêng **KanjiMichi** tải dữ liệu nội bộ bằng `fetch()` nên trình duyệt chặn khi mở bằng `file://` — khi chạy local cho web này, hãy dùng một static host bất kỳ (Live Server của VS Code, `python -m http.server`, hoặc xem bản đã deploy trên GitHub Pages). Bốn web còn lại mở file trực tiếp bình thường.

Muốn thêm web mới: tạo `web/<tên-web>/index.html`, rồi thêm một thẻ dự án tương ứng vào lưới trong `index.html` ở gốc.

## Deploy GitHub Pages (tự động bằng GitHub Actions)

Repo đã có sẵn workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml): mỗi lần push lên `main`, Actions đóng gói `index.html` + thư mục `web/` vào `_site/` rồi deploy lên GitHub Pages.

- Địa chỉ sau khi deploy: `https://tx207.github.io/StudyWithWho/`
- Lần đầu cần bật một lần trong **Settings → Pages → Build and deployment → Source: GitHub Actions** (workflow đã cấu hình `enablement` để thử tự bật; nếu lần deploy đầu báo lỗi quyền, hãy vào Settings bật tay rồi chạy lại workflow).

## Lưu ý

Nội dung dùng để học tập và tham khảo. Khi triển khai dự án thực tế, hãy đối chiếu tài liệu chính xác theo phiên bản và cấu hình đang sử dụng.
