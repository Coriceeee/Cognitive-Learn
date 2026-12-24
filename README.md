# CP151 — Vietnam admission directory candidate
Nguồn: bản dán 405 dòng cổng https://tuyensinh.moet.gov.vn/ts/thong-tin do người dùng cung cấp ngày 24/12/2026; Excel DanhMucMaCacTruongDaiHocCaoDangCongLap.xlsx (382 dòng, sheet DanhMuc A5:C386). Chưa xác minh lại trực tuyến. Ngày hiệu lực danh mục Excel chưa rõ. Mã hành chính không phải mã tuyển sinh. Không sửa tên có vẻ cũ hoặc sai chính tả trong nguồn.

`nationalAdmissionUnits2026.ts` là ứng viên thay thế `src/data/nationalAdmissionUnits2026.ts`, giữ interface đã cung cấp, giữ 20 dòng phân loại ban đầu, giữ mã hcn viết thường; các dòng mới phân loại cao đẳng sơ bộ theo tên, các phân loại còn lại UNKNOWN. `PARTIAL` được giữ để tránh khẳng định nguồn trực tiếp đã được kiểm chứng. 405/405 chỉ là số dòng bản sao. `data/` chứa cả hai danh mục gốc/chuẩn hóa, đối chiếu chính xác NFC + casefold + chuẩn hóa khoảng trắng, ứng viên liên kết phân hiệu, 265 dòng Excel chưa khớp. Không tự hợp nhất, không tạo mã tuyển sinh giả, không xác nhận hoạt động/tuyển sinh 2027. 

## Kiểm thử độc lập
Trong thư mục giải nén chạy `node --experimental-strip-types --test verify.mjs` (Node 22+). 

## Tích hợp thử trên main (không deploy)
1. Giải nén vào thư mục ngoài repository. Sao lưu `src/data/nationalAdmissionUnits2026.ts` ra ngoài repo. So sánh 20 dòng hiện tại với tệp ứng viên trước khi thay. 
2. Sao chép `nationalAdmissionUnits2026.ts` vào `src/data/nationalAdmissionUnits2026.ts`. Giữ `data/` làm nguồn staging, không nhập 382 mã hành chính vào registry mã tuyển sinh. 
3. Chạy `node --experimental-strip-types --test tests/cp143-national-institution-catalog.test.mjs tests/cp147-national-admission-evidence-coverage.test.mjs` và `npx tsc --noEmit`. Các test hoặc giao diện cố định snapshot 20 dòng cũ có thể cần cập nhật assertion sang snapshot 405 dòng; không sửa tự động hoặc bỏ qua test. Kiểm tra ID theo sourceRow không được coi là ID trường ổn định qua các snapshot mới. 
4. Kiểm tra ATLAS tìm kiếm mã BKA, QSA, RMIT, hcn, YTC, ZNH, C55, BVS. Kiểm tra NEXUS hiển thị snapshot 405 nhưng vẫn không tuyên bố nationalDenominator. 
5. Chỉ commit sau khi kiểm thử và đối chiếu nguồn trực tiếp. Không ghi Firestore hoặc deploy Rules bằng bộ này. 

Còn thiếu: danh mục GDNN đầy đủ, xác minh 265 bản ghi chưa khớp, xác nhận 117 cặp, trường đang hoạt động, ngành/phương thức từng năm. 382 bản ghi Excel mới chỉ ở staging, chưa tích hợp giao diện ATLAS. Không phải bản hoàn thiện quốc gia.
