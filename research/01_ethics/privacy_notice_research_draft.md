# Thông báo quyền riêng tư cho nghiên cứu CLA — BẢN NHÁP

<badge>CHƯA ĐƯỢC PHÊ DUYỆT — KHÔNG DÙNG ĐỂ THU THẬP DỮ LIỆU</badge>

## 1. Đơn vị và mục đích

- Đơn vị kiểm soát/phụ trách dữ liệu: **[ĐIỀN]**
- Người phụ trách nghiên cứu và liên hệ: **[ĐIỀN]**
- Protocol/version: **[ĐIỀN]**
- Mục đích nghiên cứu cụ thể: **[ĐIỀN THEO RQ/HYPOTHESIS ĐÃ FREEZE]**

Không dùng dữ liệu cho mục đích khác ngoài phạm vi đã thông báo và phê duyệt.

## 2. Dữ liệu nào có thể được thu?

Liệt kê từng trường, định nghĩa, nguồn, thời điểm, mục đích và mã missingness theo Data Dictionary đã duyệt. Chỉ thu feature có hypothesis hoặc mục đích đã xác định. Không thu dữ liệu nhạy cảm chỉ vì có thể hữu ích trong tương lai.

Không mặc định thu toàn bộ hồ sơ học bạ, thông tin liên hệ, nội dung chat, dữ liệu sức khỏe hoặc dữ liệu nhận dạng. Nếu một trường dữ liệu cần thiết, phải nêu rõ lý do và xin phê duyệt tương ứng.

## 3. Dữ liệu được xử lý như thế nào?

- Tạo participant pseudonym: **[MÔ TẢ THUẬT TOÁN/QUY TRÌNH ĐÃ DUYỆT]**
- Bảng nối danh tính: **[VỊ TRÍ, MÃ HÓA, ROLE ĐƯỢC PHÉP]**
- Research raw data: **[VỊ TRÍ/QUYỀN TRUY CẬP]**
- Processed/versioned data: **[VỊ TRÍ/QUY TẮC BIẾN ĐỔI]**
- Evidence Record và audit trail: **[VỊ TRÍ/QUYỀN TRUY CẬP]**
- External processors/AI providers, nếu có: **[TÊN, MỤC ĐÍCH, DỮ LIỆU ĐƯỢC GỬI, ĐỊA ĐIỂM XỬ LÝ]**

Không đưa dữ liệu nghiên cứu có thể nhận dạng vào prompt, log, analytics hoặc nhà cung cấp bên ngoài nếu chưa được đánh giá, phê duyệt và thông báo.

## 4. Ai có thể truy cập?

Ghi rõ từng vai trò, dữ liệu được xem, lý do, thời hạn quyền và quy trình phê duyệt export. Áp dụng least privilege và audit log. Teacher/Parent/Admin của sản phẩm không tự động có quyền Researcher; quyền Admin không tự động cho phép đọc toàn bộ dữ liệu nghiên cứu.

## 5. Lưu trữ và thời hạn

- Nhà cung cấp/nền tảng và region: **[XÁC MINH THỰC TẾ]**
- Biện pháp mã hóa khi truyền/lưu: **[XÁC MINH THỰC TẾ]**
- Thời hạn lưu raw data: **[ĐƯỢC PHÊ DUYỆT]**
- Thời hạn lưu processed data/Evidence Records: **[ĐƯỢC PHÊ DUYỆT]**
- Backup retention và lịch xóa: **[ĐƯỢC PHÊ DUYỆT]**
- Quy trình restore và áp dụng lại yêu cầu xóa: **[ĐƯỢC KIỂM THỬ]**

Không ghi “mã hóa”, “ẩn danh hoàn toàn”, “xóa vĩnh viễn” hoặc “an toàn tuyệt đối” nếu chưa có bằng chứng tương ứng. Pseudonymization không đồng nghĩa với anonymization.

## 6. Tự nguyện và rút lui

Tham gia nghiên cứu là tự nguyện. Việc từ chối/rút lui không ảnh hưởng quyền sử dụng chức năng cốt lõi của CLA hoặc kết quả học tập/tuyển sinh. Nêu rõ đầu mối tiếp nhận yêu cầu, cách xác minh, thời gian phản hồi và phạm vi xử lý.

Trước khi phát hành, phải giải thích rõ:
- Dữ liệu nào sẽ ngừng thu thập ngay khi rút.
- Dữ liệu nhận dạng/pseudonymized/raw/processed nào có thể xóa hoặc hạn chế.
- Cách xử lý dữ liệu đã tổng hợp, đã chia sẻ, backup và model artifact.
- Trường hợp nào dữ liệu không thể thu hồi và căn cứ được phê duyệt.

## 7. Sự cố và liên hệ

- Kênh báo cáo sự cố: **[ĐIỀN]**
- Người tiếp nhận và quy trình escalation: **[ĐIỀN]**
- Thời hạn xử lý/thông báo: **[ĐIỀN THEO CHÍNH SÁCH ĐƯỢC DUYỆT]**
- Kênh yêu cầu truy cập/chỉnh sửa/rút lui: **[ĐIỀN]**

## 8. Lịch sử phiên bản và phê duyệt

- Notice version: **[ĐIỀN]**
- Ngày hiệu lực: **[CHỈ ĐIỀN SAU KHI DUYỆT]**
- Người soạn/người rà soát/người phê duyệt: **[ĐIỀN]**
- Evidence/approval reference: **[ĐIỀN]**
