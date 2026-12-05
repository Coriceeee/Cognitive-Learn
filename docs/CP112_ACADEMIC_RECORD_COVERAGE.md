# CP112 — Academic Record Coverage & Missingness

## Mục tiêu
Làm rõ mức độ đầy đủ của học bạ 6 học kỳ để học sinh hiểu hệ thống vẫn đọc được dữ liệu một phần, nhưng không bù điểm hoặc biến học kỳ thiếu thành điểm 0.

## Phạm vi
- Tổng hợp 6 học kỳ thành số kỳ có dữ liệu, đủ điểm, đang nhập dở và chưa có điểm.
- Hiển thị độ phủ theo 9 môn đang khóa trong hồ sơ.
- Giữ riêng COMPLETE / PARTIAL / MISSING; điểm 0 là quan sát hợp lệ.
- GPA năm chỉ xuất hiện khi cả hai học kỳ của năm đó hoàn chỉnh.
- GPA tổng chỉ dựa trên các năm có GPA hợp lệ theo quy tắc hiện hành; không tự nội suy năm thiếu.
- Không thay đổi công thức GPA, schema Firestore, dữ liệu người dùng hoặc GPA integrity gate.

## Kiểm thử
- 5/6 học kỳ hoàn chỉnh: đọc được 5 kỳ; kỳ thứ sáu giữ MISSING; GPA năm tương ứng là null.
- Một học kỳ PARTIAL: có dữ liệu nhưng không được tính là COMPLETE.
- Điểm 0: vẫn là điểm đã quan sát.
- 0/6 học kỳ: không tạo GPA.
- UI giải thích rõ quy tắc hai học kỳ cho GPA năm.

## Giới hạn
Đây là kiểm tra độ phủ và tính nhất quán của dữ liệu đã nhập, không xác nhận học bạ của nhà trường. Dự báo điểm thi vẫn phải phân biệt riêng với GPA học bạ và cần dữ liệu outcome để kiểm định.


## Execution record
- Implemented directly on `main`; final test-harness commit: `19404954d345535668802d2900cd9959e5820d75`.
- GitHub Actions run `47484661375` passed the full offline regression suite, CP111/CP112 contracts, TypeScript API checks and production build.
- No Firebase schema, Firestore Rules, user data or prediction formula was changed.
