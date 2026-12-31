# CP153 — Thu thập danh mục GDNN (staging)

Không ghi đè CP151/152, không ghi Firestore, không duyệt hoặc công bố tự động. Công cụ thu thập dữ liệu công khai từ cổng GDNN TP.HCM (phân trang, tự đọc tổng tại thời điểm chạy) và bảng E.1.77 của QCVN 09:2025/BCA. QCVN là danh mục mã tham chiếu lịch sử, có cả đơn vị nước ngoài/đã đổi tên; mọi dòng đều chờ đối chiếu địa bàn và hiện trạng. Mã cục bộ HCM là mã theo URL nội bộ CLA, không phải mã tuyển sinh.

## Chạy từ repository
```powershell
python -m pip install beautifulsoup4 pymupdf
python -m unittest discover -s tests -p test_cla_vocational_cp153.py -v
python tools/cla_collect_vocational_cp153.py
```
Nếu tải PDF thất bại, tải PDF gốc chính thức rồi chạy lại (mỗi lần tạo thư mục báo cáo mới):
```powershell
python tools/cla_collect_vocational_cp153.py --skip-hcm --pdf "C:\duong-dan\08-bcaa.pdf"
```

Kết quả tại `reports/admission/cp153-YYYYMMDD-HHMMSS/`: `raw/` lưu phản hồi gốc, `manifest.json` có hash SHA-256, URL và thời điểm, `candidates.json` có bản ghi chờ duyệt, `summary.json` có lỗi và số lượng. Chỉ gửi summary trước; không commit thư mục raw khi chưa xem kích thước và nội dung. Exit 2 nghĩa là thu thập không hoàn chỉnh hoặc lỗi; dữ liệu đã lấy vẫn giữ để kiểm tra. Exit 0 không có nghĩa đã bao phủ toàn quốc hoặc đã xác minh danh tính.

10 test độc lập dùng fixture HTML và PDF tổng hợp, không phải test trực tuyến. Chưa chạy trên HTML/PDF nguyên bản vì môi trường tạo bộ mã không tải được tệp gốc. Parser có thể cần chỉnh theo cấu trúc nguồn; không lấy số dòng dự kiến làm số thực tế. Cần đối chiếu danh mục GDNN toàn quốc, dữ liệu các tỉnh, trường sáp nhập và loại hình trước khi kết nối ATLAS/NEXUS.


## Pagination recovery and staging gate

- The HCM portal currently reports 281 listing entries. The collector derives the expected page count from the first verified page and records each verified page, missing page and page-level error separately.
- A malformed or redirected page no longer stops collection of later pages. The run remains incomplete and exits non-zero while any page is missing.
- The resume tool retries only missing pages, preserves every original response and can resume a non-contiguous page set without re-downloading pages already verified.
- The staging tool refuses to generate the Admin snapshot unless every expected HCM page is verified and the source row count matches. No partial snapshot is published to ATLAS or Firestore.
