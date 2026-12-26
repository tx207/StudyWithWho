#!/usr/bin/env bash
# Chạy nhanh Website Hub bằng 1 click từ thư mục gốc repo (Linux/macOS).
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/website-hub" || exit 1

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 chưa được cài hoặc không tìm thấy trong PATH."
  echo "Hãy cài Python 3 bằng trình quản lý gói của hệ điều hành bạn đang dùng."
  read -r -p "Nhấn Enter để đóng cửa sổ... " _
  exit 1
fi

python3 launcher.py --root ..
status=$?
echo
echo "Website Hub đã dừng."
read -r -p "Nhấn Enter để đóng cửa sổ... " _
exit "$status"
