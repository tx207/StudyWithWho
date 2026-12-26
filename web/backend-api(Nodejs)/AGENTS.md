# AGENTS.md — NodeAPI: lộ trình Backend & API từ Login tới Portal

Thư mục này chứa trang lộ trình tĩnh `lo-trinh-backend-api-12-thang.html` và bộ khung làm việc với AI
cho dự án web tổng hợp sẽ được xây theo lộ trình đó. Khi bắt đầu code ứng dụng thật (từ GĐ1), tạo cấu trúc
`client/` + `server/` theo mục "Cấu trúc đích đến" trong trang lộ trình — không tạo hết thư mục từ ngày đầu,
tới giai đoạn nào thêm thư mục đó.

## Thứ tự giai đoạn (không nhảy cóc)

1. **GĐ1 · Auth (Tuần 1–2) — đang ở đây:** bảng `users`, 4 API register/login/logout/me, hash mật khẩu.
2. **GĐ2 · URL Shortener (Tuần 3–4):** web nhỏ #1, thông vòng đời từ DB → API → JS, học phân quyền sở hữu.
3. **GĐ3 · Mini Shop & Flash Sale (Tuần 5–8):** transaction, idempotency, index, k6 load test, race condition.
4. **GĐ4 · Deploy thật (Tuần 9–10):** logging, error handler tập trung, Docker Compose, VPS + HTTPS.
5. **GĐ5 · Portal & mở rộng (Tuần 11+):** rút `shared/`, trang Portal đăng nhập một lần, thêm Chat/Upload/Newsfeed, cuối cùng mới tách thử microservice.

Chưa xong checklist "điều kiện qua màn" của một giai đoạn thì chưa sang giai đoạn sau.
Chưa tới GĐ3 đừng cài Redis; chưa tới GĐ4 đừng đụng Docker/Kubernetes.

## Phân vai với AI

- **Con người viết 100% backend + JS logic** (API, DB, mọi file `.js` trong `client/` — gồm `shared/api.js` dùng chung và handler JS theo từng thư mục màn hình).
- Gặp bug → skill `debug-coach`: gợi ý hướng điều tra từng bước, không đưa code hoàn chỉnh.
- Xong tính năng / qua màn → skill `backend-review`: soi bảo mật & đúng spec, báo cáo trước, không tự sửa.
- Xong luồng ở client → skill `ui-polish`: chỉ làm đẹp HTML/CSS trên branch riêng, giữ nguyên hành vi JS.
- Quy trình học với AI (chi tiết ở phần 08 trang lộ trình): Thử trước (timebox + ghi giả thuyết) → Hỏi để hiểu (hint/giải thích/phản biện, không xin code hoàn chỉnh) → Tự viết lại từ bộ nhớ → Kiểm tra không AI. Phần nghiệp vụ lõi của chặng đang học không ủy quyền cho AI.

Code xong (luồng chạy thông từ giao diện xuống DB) mới gọi AI làm đẹp. Đo tiến độ bằng tính năng chạy thật,
không đo bằng giờ xem tutorial.

## Quy tắc bảo mật tối thiểu (áp dụng mọi giai đoạn)

- Không bao giờ lưu mật khẩu thô; hash bằng bcrypt/argon2; API không trả `password_hash` ra ngoài.
- Không gửi `.env`/secret lên AI công cộng; kiểm chứng mọi package AI gợi ý (tồn tại trên registry, ngày đăng ký, maintainer) trước khi cài.
- Dùng AI để học, không ủy quyền: vật lộn có timebox trước khi hỏi; prompt mẫu nằm ở phần 08 của trang lộ trình.
- Mọi query dùng parameterized query — không nối chuỗi SQL.
- Secret nằm trong `.env`; `.env` luôn có trong `.gitignore`, không bao giờ commit.
- Mọi thay đổi schema đi qua migration; dựng lại DB trống chỉ bằng cách chạy lại toàn bộ migration.
- Mọi API trả cùng một format `{ success: true, data }` / `{ success: false, error: { code, message } }` — chốt từ GĐ1, không đổi giữa đường.
- Chống brute-force `/login` từ sớm: giới hạn số lần thử sai, không để bị dò mật khẩu không giới hạn.
- Chưa đăng nhập → `401`; đã đăng nhập nhưng đụng dữ liệu người khác → `403` (hoặc `404`).
- Production không lộ stack trace; lỗi đi qua error handler tập trung; `GET /health` phản ánh app + DB còn sống.
- Kiến trúc mỗi module: Controller mỏng → Service (nghiệp vụ) → Repository (SQL/ORM); module này không query trực tiếp bảng của module khác, chỉ gọi qua service công khai.

## Skills

- `.agents/skills/debug-coach/SKILL.md` — huấn luyện debug: gợi ý, không làm hộ.
- `.agents/skills/backend-review/SKILL.md` — review bảo mật/đúng spec theo checklist.
- `.agents/skills/ui-polish/SKILL.md` — làm đẹp giao diện, không đổi logic/wiring JS.
