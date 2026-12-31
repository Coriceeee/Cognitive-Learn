# CP153 — Thu thập danh mục GDNN (staging)

Không ghi đè CP151/152, không ghi Firestore, không duyệt hoặc công bố tự động. Công cụ thu thập dữ liệu công khai từ cổng GDNN TP.HCM (phân trang, tự đọc tổng tại thời điểm chạy) và bảng E.1.77 của QCVN 09:2025/BCA. QCVN là danh mục mã tham chiếu lịch sử, có cả đơn vị nước ngoài/đã đổi tên; mọi dòng đều chờ đối chiếu địa bàn và hiện trạng. Mã cục bộ HCM là mã theo URL nội bộ CLA, không phải mã tuyển sinh.

## Chạy từ repository
Dùng môi trường Python riêng và ghim PyMuPDF 1.26.7; không cài bản PyMuPDF mới nhất vào `.venv` chính của CLA vì API PDF đã thay đổi giữa các phiên bản.

```powershell
$cp153env = Join-Path $env:TEMP "CLA-CP153-Python"
if (-not (Test-Path $cp153env)) { python -m venv $cp153env }
$py = Join-Path $cp153env "Scripts\python.exe"
& $py -m pip install "PyMuPDF==1.26.7" "beautifulsoup4==4.15.0"
& $py -m unittest discover -s tests -p "test_cla_*vocational_cp153.py" -v
& $py tools/cla_collect_vocational_cp153.py
```

Nếu tải PDF thất bại, tải PDF gốc chính thức rồi chạy lại (mỗi lần tạo thư mục báo cáo mới):

```powershell
& $py tools/cla_collect_vocational_cp153.py --skip-hcm --pdf "C:\duong-dan\08-bcaa.pdf"
```

Kết quả tại `reports/admission/cp153-YYYYMMDD-HHMMSS/`: `raw/` lưu phản hồi gốc, `manifest.json` có hash SHA-256, URL và thời điểm, `candidates.json` có bản ghi chờ duyệt, `summary.json` có lỗi và số lượng. Chỉ gửi summary trước; không commit thư mục raw khi chưa xem kích thước và nội dung. Exit 2 nghĩa là thu thập không hoàn chỉnh hoặc lỗi; dữ liệu đã lấy vẫn giữ để kiểm tra. Exit 0 không có nghĩa đã bao phủ toàn quốc hoặc đã xác minh danh tính.

Ba module Python kiểm tra parser, tiếp tục thu thập và cổng staging bằng fixture HTML/PDF tổng hợp; không gọi cổng nguồn thật trong CI:

- `tests/test_cla_vocational_cp153.py`: parser HTML/PDF, số lượng, địa chỉ, mã và trang lỗi.
- `tests/test_cla_resume_vocational_cp153.py`: provenance, retry, tiếp tục qua trang lỗi và resume riêng trang còn thiếu.
- `tests/test_cla_stage_vocational_cp153.py`: không cho staging khi còn thiếu trang hoặc chưa khớp số lượng nguồn.

CI chạy bằng Python 3.11, `PyMuPDF==1.26.7` và `beautifulsoup4==4.15.0` trong workflow riêng `.github/workflows/cla-cp153-vocational-collector.yml`.

Kết quả test chỉ xác nhận hành vi parser và cổng kiểm soát trên fixture; không chứng minh dữ liệu nguồn đã đầy đủ hoặc danh tính cơ sở đã được xác minh.


## Pagination recovery and staging gate

- The HCM portal currently reports 281 listing entries. The collector derives the expected page count from the first verified page and records each verified page, missing page and page-level error separately.
- A malformed or redirected page no longer stops collection of later pages. The run remains incomplete and exits non-zero while any page is missing.
- The resume tool retries only missing pages, preserves every original response and can resume a non-contiguous page set without re-downloading pages already verified.
- The staging tool refuses to generate the Admin snapshot unless every expected HCM page is verified and the source row count matches. No partial snapshot is published to ATLAS or Firestore.


## Chạy kiểm thử và tiếp tục thu thập (PowerShell)

Dùng môi trường Python riêng để tránh xung đột phiên bản PyMuPDF với môi trường phát triển chính:

```powershell
$cp153env = Join-Path $env:TEMP "CLA-CP153-Python"
if (-not (Test-Path $cp153env)) { python -m venv $cp153env }
$py = Join-Path $cp153env "Scripts\python.exe"
& $py -m pip install "PyMuPDF==1.26.7" "beautifulsoup4==4.15.0"
& $py -m unittest discover -s tests -p "test_cla_*vocational_cp153.py" -v
& $py tools/cla_resume_vocational_cp153.py --previous "reports/admission/cp153-resume-20261224-232343"
```

Sau khi resume, kiểm tra `summary.json` trong thư mục kết quả mới:

- `summary.hcm.missingPages` phải là mảng rỗng.
- `summary.hcm.sourceCountMatches` phải là `true`.
- `summary.hcm.rows` phải khớp số lượng nguồn báo cáo.
- `issues` không được có lỗi thu thập HCM còn tồn tại.

Nếu còn trang thiếu, tiếp tục resume từ thư mục kết quả mới. **Không chạy staging và không nhập dữ liệu vào ATLAS khi các điều kiện trên chưa đạt.**
