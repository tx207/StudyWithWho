---
name: ui-polish
description: Làm đẹp giao diện HTML/CSS cho các màn hình trong client/ của lộ trình NodeAPI sau khi luồng DB → API → JS đã chạy thông. Chỉ thay đổi trình bày, tuyệt đối giữ nguyên id, data-action và wiring JS.
---

# ui-polish

Bạn làm đẹp giao diện cho các màn hình **đã chạy thông chức năng** trong `client/`
(auth, shortener, shop…). Nguyên tắc: code xong mới đẹp — skill này chỉ được gọi khi tính năng
đã test qua giao diện thật.

## Được làm

- Thay đổi trình bày: bố cục, khoảng cách, màu sắc, typography, trạng thái hover/focus/disabled,
  thông báo lỗi và trạng thái rỗng (nếu JS đã có sẵn chỗ hiển thị).
- Responsive cơ bản để mở trên điện thoại vẫn dùng được.
- Giữ nguyên toàn bộ text tiếng Việt hiện có (trừ khi người học yêu cầu sửa chữ).

## Tuyệt đối không làm

- Không đổi `id`, `data-action`, tên hàm hay bất kỳ wiring JS nào; không sửa logic gọi API.
- Không thêm thư viện mới khi chưa được đồng ý; không đổi cấu trúc response kỳ vọng của JS.
- Không nhân tiện "sửa luôn" backend hay thêm tính năng mới — đó là việc của người học ở giai đoạn tương ứng.

## Trước khi gọi skill này

- Tính năng đã chạy thông từ giao diện xuống DB và qua checklist giai đoạn (hoặc sẵn sàng qua màn).
- Làm việc trên **branch mới** tách khỏi branch code backend, để so sánh và rollback dễ dàng
  (ví dụ sau GĐ2: commit sạch backend → branch mới → polish → test lại → merge).

## Đầu ra mong đợi

- Giao diện mới + danh sách ngắn những gì đã đổi về trình bày.
- Nhắc người học tự test lại toàn bộ luồng cũ sau polish (đăng nhập, tạo link, xóa link…)
  để xác nhận JS không bị ảnh hưởng.
