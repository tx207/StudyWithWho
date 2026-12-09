# KanjiMichi

Website tĩnh HTML, CSS và JavaScript. Không có backend hoặc package manager trong repository; tiến độ được lưu trong `localStorage` của trình duyệt.

## Chạy

Do trình duyệt chặn `fetch()` từ file trực tiếp, chạy máy chủ tĩnh từ thư mục dự án, ví dụ `python -m http.server 8000`, rồi mở `http://localhost:8000`.

## Dữ liệu khóa học

- `data/minna_kanji_eigoban_536_units.json` là dữ liệu unit/quan hệ thứ tự do người dùng cung cấp. CSV gốc được lưu kèm để đối chiếu.
- Một ký tự là master Kanji theo ID = chính ký tự đó. Mỗi vị trí unit được giữ riêng qua `source_unit` và `position`; 有 vẫn nằm ở Unit 14 và 38.
- Nguồn được mô tả trong `metadata.sources` của JSON (3A Network, en nihongo, Yamagata University). Giấy phép sử dụng lại danh sách theo unit không được các tệp đính kèm nêu rõ; cần xác nhận quyền trước khi phân phối công khai.
- JSON chỉ có ký tự, thứ tự và unit. Âm đọc, nghĩa, Hán-Việt, số nét, từ/câu ví dụ, JLPT và dữ liệu stroke order chưa có, nên giao diện không tự điền chúng.

## Kiểm tra dữ liệu

`node scripts/validate-course.mjs` kiểm tra số unit, các tổng, review units, mục trống/khoảng trắng/trùng nội bộ, số unique, thứ tự quan hệ và vị trí 有. Có thể truyền đường dẫn JSON khác làm đối số để kiểm tra trước khi thay dữ liệu.

`app.js` sử dụng danh sách 536 lượt Kanji trong `data/minna_kanji_eigoban_536_units.json` để hiển thị lộ trình, flashcard, tiến độ đã nhớ/cần ôn, tìm kiếm/lọc và quiz nhận diện Unit. `handwriting.js` thêm tìm kiếm chữ viết tay và luyện viết Learn/Practice/Test. Engine nhận dạng chạy ngoại tuyến trên trình duyệt với mẫu nét KanjiCanvas; từ điển và SVG thứ tự nét được lưu cục bộ. Các glosses trong KANJIDIC2 là tiếng Anh.

## Tìm kiếm chữ viết tay và luyện viết

- Mở `Tra cứu` → `Viết tay`, viết một ký tự trong ô và chọn một gợi ý. Nhận dạng chạy cục bộ; engine không cung cấp confidence score.
- Mở `Luyện viết` để xem/điều khiển animation thứ tự nét, luyện với mẫu, hoặc làm bài kiểm tra theo nghĩa/cách đọc. Các kết quả viết được lưu trong cùng `localStorage` tiến độ; chữ viết sai được đưa vào danh sách ôn tập.
- Số nét được so với KANJIDIC2. Thứ tự nét chưa được chấm tự động. KANJIDIC2 không có nghĩa tiếng Việt hoặc từ vựng ví dụ.
- Tệp nguồn, cách dựng lại dictionary/SVG và giấy phép được ghi trong `data/SOURCES.md`. KANJIDIC2 và KanjiVG có điều khoản Share-Alike; giữ ghi công và license khi phân phối dữ liệu dẫn xuất.
- Chạy qua máy chủ tĩnh (`py -3 -m http.server 8000`) để trình duyệt có thể tải các engine và dữ liệu cục bộ.

## Kiểm tra

`node --check app.js`, `node --check handwriting.js`, `node scripts/validate-course.mjs`, `py -3 -m py_compile scripts/build-kanji-assets.py` và `node scripts/test-recognizer.mjs` kiểm tra cú pháp, tính nhất quán dữ liệu và vector tham chiếu engine. Kiểm thử thao tác canvas trên trình duyệt chuột/cảm ứng vẫn cần chạy trên thiết bị; model không trả confidence nên ứng dụng không hiển thị điểm confidence giả.

## Kiểm tra và đánh giá

### Minna no Nihongo — ngân hàng JLPT-style

- `data/minna-assessment-bank.json` là ngân hàng tĩnh **1.000 câu**, đúng **20 câu cho từng bài trong 50 bài**. Từng câu có ID riêng, 4 lựa chọn khác nhau, đáp án và giải thích; cặp câu hỏi/ngữ cảnh được kiểm tra trùng lặp trên toàn ngân hàng.
- Ngân hàng có 11 dạng: đọc Kanji trong từ, chọn cách viết Kanji, biểu thức theo ngữ cảnh, từ gần nghĩa, cách dùng/kết hợp từ, nhận diện mẫu ngữ pháp trong câu, sắp xếp câu (文の組み立て), vận dụng dịch ý sang tiếng Nhật, nhận diện chức năng ngữ pháp, đọc hiểu câu ngắn và chọn từ vựng.
- Bài 1–25 được gắn N5; bài 26–50 được gắn N4 theo phân loại trong dữ liệu khóa học. Mỗi mục có độ khó 1–5, ước lượng theo cấp độ, tiến trình bài học và độ phức tạp từ/cấu trúc. Đây là mức phân tầng phục vụ luyện tập, không phải thang điểm độ khó chính thức do JLPT công bố.
- Câu hỏi/đáp án/lời giải được dựng từ `data/minna-textbook.json` và `data/minna-no-nihongo-50-lessons.json`. Câu sắp xếp lấy các đoạn câu có thật trong dữ liệu bài học; câu vận dụng lấy bài tập nguồn. Các cặp từ–cách đọc không cùng dạng từ (chẳng hạn `～ます` so với dạng từ điển) bị loại khỏi câu đọc/chính tả. Không sao chép đề thi JLPT chính thức.
- Màn hình thiết lập cho chọn một/nhiều bài hoặc cả quyển, 10/20 câu mỗi bài, ưu tiên độ khó, thi thử hoặc luyện tập và giới hạn thời gian. Bộ lọc độ khó là mức **ưu tiên**; hệ thống thêm mục ở mức khác khi cần để đủ số câu đã chọn.
- Khi làm bài: có đồng hồ, thanh tiến độ, lưới điều hướng câu, đánh dấu xem lại, phím tắt 1–4/←/→/S, lưu và tiếp tục bài dở. Chế độ thi ẩn đáp án đến khi nộp; chế độ luyện tập phản hồi ngay.
- Sau khi nộp: có điểm, thống kê theo dạng câu, lọc câu đúng/sai/bỏ trống, đối chiếu đáp án và giải thích, luyện lại câu sai và lịch sử kết quả. Tối đa 50 kết quả Minna gần nhất được lưu cục bộ.

### Kanji — kiểm tra theo Unit và thi thử JLPT

- `assessment.js` có bài kiểm tra theo Unit với mặc định **20 câu/Unit**. Chọn nhiều Unit sẽ tạo 20 câu riêng cho từng Unit; không trộn chữ từ Unit khác. Unit mặc định là Unit người học đang mở, có thể đổi/chọn cả quyển.
- Ngân hàng Kanji hiện khai thác 4 dạng phù hợp dữ liệu đang có: Kanji → nghĩa, nghĩa → Kanji, Kanji → cách đọc và Hiragana → Kanji. Mỗi câu có 4 lựa chọn không trùng, đáp án đúng luôn nằm trong lựa chọn; các cặp ký tự/dạng hỏi trong cùng Unit không lặp.
- Thi thử JLPT lọc theo nhãn cấp độ legacy của từ điển (4→N5, 3→N4, 2→N3, 1→N2). Bộ từ điển chưa có nhãn N1. Dữ liệu Kanji hiện chủ yếu là ký tự, nghĩa và âm đọc; vì vậy không tự tạo phần từ vựng theo ngữ cảnh, đọc đoạn, nghe hoặc audio giả.
- Luồng thi có chế độ thi thử/luyện tập, đồng hồ, tiến độ, điều hướng câu, đánh dấu, nộp bài, đối chiếu từng câu, luyện lại câu sai và mở lại kết quả từ lịch sử. Phím tắt: 1–4 chọn đáp án, ←/→ chuyển câu, F đánh dấu.
- SRS tăng độ vững theo số lần thực hành và độ chính xác; một lần trả lời đúng không tự động đánh dấu Kanji đã thuộc. Trạng thái kỹ năng và lịch sử ôn được lưu riêng.

### Lưu trữ và giới hạn

Toàn bộ session, câu trả lời, lịch sử, tiến độ kỹ năng và trạng thái học được lưu trong `localStorage` trên thiết bị/trình duyệt hiện tại. Repository không có backend, tài khoản hoặc đồng bộ giữa thiết bị. Muốn đồng bộ đa thiết bị cần bổ sung dịch vụ xác thực và database.

Các trang JLPT tham chiếu cấu trúc dạng câu hỏi công khai: [JLPT Test Sections](https://www.jlpt.jp/e/guideline/testsections.html) và [Sample Questions](https://www.jlpt.jp/e/samples/forlearners.html). Nội dung trong ngân hàng là câu hỏi biên soạn mới từ dữ liệu Minna kèm dự án, không phải đề thi chính thức.

### Kiểm thử tự động

Chạy từ thư mục dự án:

```bash
python scripts/build-minna-assessment-bank.py
node scripts/test-minna-assessment.mjs
node scripts/test-assessment.mjs
node scripts/test-kanji-unit-bank.mjs
node scripts/test-question-bank.mjs
node scripts/validate-course.mjs
node scripts/test-recognizer.mjs
```

Các test kiểm tra ngân hàng 1.000 câu/50 bài, số dạng, độ khó, tính duy nhất, tính toàn vẹn 4 lựa chọn, khả năng sinh 20 câu cho 47 Unit Kanji đang có dữ liệu và nhiều Unit cùng lúc, bộ đề JLPT 162 câu, dữ liệu khóa học và vector tham chiếu nhận dạng.
