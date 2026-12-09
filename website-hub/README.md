# Website Hub

Dashboard local tự tìm các thư mục con có `index.html` và hiển thị chúng thành danh sách có thể tìm kiếm.

## Cách dùng trên Windows

1. Giải nén thư mục `website-hub` vào **thư mục cha đang chứa các website con**. Ví dụ:

   ```text
   My-Websites/
   ├── website-hub/
   │   ├── launcher.py
   │   └── README.md
   ├── portfolio/
   │   └── index.html
   ├── shop-demo/
   │   └── index.html
   └── game/
       └── index.html
   ```

2. Mở Terminal/CMD tại thư mục `website-hub` và chạy:

   ```bash
   python launcher.py --root ..
   ```

   Nếu lệnh `python` không hoạt động, thử `py -3 launcher.py --root ..`.

3. Dashboard sẽ mở tại **http://127.0.0.1:8765/**. Nhấn `Ctrl+C` trong cửa sổ terminal để tắt.

## Linux (không cần mở Terminal thủ công)

1. Nhấp phải vào `start-linux.sh` → **Properties / Thuộc tính** → **Permissions / Quyền**.
2. Bật **Allow executing file as a program / Cho phép thực thi tệp như chương trình**.
3. Đóng cửa sổ thuộc tính, sau đó nhấp đúp `start-linux.sh` và chọn **Run / Run in Terminal** nếu được hỏi.

Script sẽ tự chạy `python3 launcher.py --root ..` và mở dashboard trong trình duyệt. Giữ cửa sổ terminal đang chạy để dashboard tiếp tục hoạt động; nhấn `Ctrl+C` để dừng.

Nếu môi trường desktop không cho nhấp đúp chạy script, có thể chạy bằng Terminal:

```bash
./start-linux.sh
```

## macOS

Mở Terminal tại thư mục `website-hub` và chạy:

```bash
python3 launcher.py --root ..
```

## Tuỳ chọn

- Đổi thư mục cần quét: `python launcher.py --root "D:/My Websites"`
- Đổi cổng: `python launcher.py --root .. --port 9000`
- Không tự bật trình duyệt: thêm `--no-browser`

Không cần cài thư viện Python bên ngoài. Server chỉ lắng nghe trên `127.0.0.1` (máy của bạn), không công khai ra mạng LAN/Internet.

Mỗi website con cần có file `index.html`. Dashboard quét cả thư mục lồng nhau; bỏ qua một số thư mục hệ thống/phụ thuộc như `.git`, `node_modules`, `.venv`.
