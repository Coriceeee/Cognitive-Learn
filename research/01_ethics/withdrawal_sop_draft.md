# Quy trình rút khỏi nghiên cứu và xử lý dữ liệu — BẢN NHÁP

<badge>CHƯA ĐƯỢC PHÊ DUYỆT — KHÔNG DÙNG VẬN HÀNH</badge>

## 1. Phạm vi

SOP này chỉ áp dụng cho **research participation**. Nó không thay thế quy trình rút product consent hiện có và không tự động xóa hồ sơ học tập trong tài khoản sản phẩm.

## 2. Nguyên tắc

- Tiếp nhận yêu cầu rút lui một cách tôn trọng, không gây áp lực yêu cầu người tham gia giải thích.
- Ngừng các hoạt động thu thập nghiên cứu mới trong thời gian xác minh theo quy trình được duyệt.
- Không xóa hoặc sửa raw data một cách tùy tiện để làm đẹp kết quả.
- Đồng thời, không dùng nhãn “immutable” để từ chối một yêu cầu xóa/giới hạn xử lý đã được phê duyệt.
- Mọi hành động phải có người chịu trách nhiệm, thời điểm, lý do và bằng chứng kiểm tra.
- Không đưa tên thật, số điện thoại, chữ ký, UID hoặc nội dung yêu cầu rút lui vào research dataset.

## 3. Quy trình xử lý đề xuất

1. **Tiếp nhận:** ghi nhận yêu cầu trong hệ thống quản lý consent riêng, không ghi nội dung định danh vào Evidence Record.
2. **Xác minh:** xác minh người yêu cầu theo kênh đã được phê duyệt; không thu thêm giấy tờ ngoài mức cần thiết.
3. **Chặn thu thập:** đặt trạng thái research participation thành withdrawn/revoked và chặn mọi lần thu thập hoặc tạo Evidence Record mới.
4. **Xác định phạm vi:** truy xuất bằng pseudonym và inventory các raw records, processed datasets, Evidence Records, exports, logs, backups và downstream artifacts.
5. **Áp dụng chính sách:** phân loại từng nhóm dữ liệu thành delete, restrict, retain under approved basis, aggregate/de-identify hoặc action pending review. Chỉ áp dụng khi đã có quyết định được phê duyệt.
6. **Xử lý bản sao:** thực hiện với backup/export theo retention schedule; nếu chưa thể xử lý ngay, ghi rõ thời hạn và trạng thái, không báo đã xóa hoàn tất.
7. **Xác minh độc lập:** kiểm tra lại các kho dữ liệu và quyền truy cập; fail closed nếu không thể duyệt hết phạm vi.
8. **Phản hồi:** thông báo kết quả, phần chưa thể xử lý, giới hạn và kênh khiếu nại cho người yêu cầu.
9. **Cập nhật nghiên cứu:** cập nhật participant flow/dropout reason và dataset freeze manifest; không sửa kết quả đã phân tích để che giấu dropout.
10. **Đóng yêu cầu:** chỉ đóng khi có evidence theo từng kho và người phê duyệt.

## 4. Xử lý theo lớp dữ liệu

| Lớp dữ liệu | Hành động phải được chính sách quyết định |
|---|---|
| Bảng định danh ↔ pseudonym | Thu hồi quyền truy cập, xóa hoặc giữ riêng theo căn cứ đã duyệt |
| Raw immutable table | Dừng bổ sung; xác định delete/crypto-erase/restrict và lưu audit |
| Processed/versioned dataset | Tạo bản phát hành mới hoặc loại trừ participant theo SAP; giữ lineage |
| Evidence Record | Ngăn tạo mới; xử lý record cũ theo chính sách retention/withdrawal |
| Aggregate/report | Đánh giá khả năng tái nhận dạng và chính sách giữ |
| Model/artifact | Đánh giá ảnh hưởng, khả năng retrain/unlearning và nghĩa vụ đã thông báo |
| Exports/logs | Xác định người nhận, thu hồi hoặc yêu cầu xử lý theo thỏa thuận |
| Backups | Áp dụng expiry/tombstone khi restore; không tuyên bố xóa trước khi xác minh |

## 5. Audit event tối thiểu

Chỉ lưu các trường được phê duyệt và không chứa thông tin định danh trực tiếp:
- event ID;
- pseudonym/reference nội bộ được bảo vệ;
- trạng thái trước/sau;
- thời điểm UTC;
- action code;
- data-scope affected;
- actor role/reference;
- approval reference;
- verification result;
- unresolved items.

Không lưu bản sao chữ ký, giấy tờ tùy thân hoặc lời giải thích riêng tư trong audit event.

## 6. Điều kiện trước khi SOP có hiệu lực

- [ ] Protocol và withdrawal policy được phê duyệt.
- [ ] Notice, assent và parent/guardian permission thống nhất với SOP.
- [ ] Có data inventory cho raw/processed/evidence/export/log/backup/model.
- [ ] Có người chịu trách nhiệm và quyền xử lý cho từng kho.
- [ ] Có test dừng collection và chặn Evidence Record mới.
- [ ] Có test delete/restrict/backup restore/tombstone theo từng trường hợp.
- [ ] Có quy trình phản hồi và escalation.
- [ ] Có người phê duyệt, ngày hiệu lực và version.

Nếu thiếu bất kỳ điều kiện nào, SOP giữ trạng thái DRAFT và không được dùng để tuyên bố CLA đã hỗ trợ withdrawal research end-to-end.
