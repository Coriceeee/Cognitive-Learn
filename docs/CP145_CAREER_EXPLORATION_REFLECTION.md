# CP145 — Diễn giải hồ sơ hướng nghiệp cá nhân

## Mục tiêu

Nối các trường hồ sơ hướng nghiệp v2 đã được lưu trong Firestore với phần tổng hợp hướng nghiệp trong ATLAS. Không dừng ở việc thu thập dữ liệu; học sinh cần nhìn thấy dữ liệu mình đã khai, hiểu phần nào còn thiếu và có bước trải nghiệm nhỏ để kiểm chứng.

## Phạm vi triển khai

- Tổng hợp hoạt động quan tâm, kỹ năng tự đánh giá, giá trị nghề nghiệp và môi trường làm việc mong muốn.
- Hiển thị trạng thái có/không có mô tả trải nghiệm và minh chứng; không tuyên bố các mô tả đã được xác minh.
- Đưa ra tối đa ba hành động trải nghiệm gắn với hoạt động học sinh đã chọn.
- Đưa ra câu hỏi phản tư gắn với giá trị và môi trường làm việc học sinh ưu tiên.
- Thống kê câu trả lời tự đối chiếu YES/NO/UNSURE nhưng không dùng để loại ngành.
- Không tạo điểm Career Fit, xác suất nghề nghiệp, xếp hạng ngành hoặc suy luận năng lực từ dữ liệu tự khai.

## Nguyên tắc

1. Dữ liệu tự khai phải luôn được gắn nhãn tự khai.
2. Thiếu dữ liệu vẫn là thiếu; không tự tạo sở thích, kỹ năng hoặc giá trị mặc định.
3. Kỹ năng tự đánh giá không phải năng lực đã kiểm định.
4. Trải nghiệm và minh chứng do học sinh mô tả chưa phải xác minh độc lập.
5. Học sinh là người quyết định; nội dung tổng hợp chỉ hỗ trợ khám phá và tự phản tư.

## Kiểm thử

- `npm run test:cp144:career-profile`
- `npm run test:cp145:career-reflection`
- `npm test`
- TypeScript production build và CP31/CP68 browser QA.

CP145 chỉ thay đổi phần tổng hợp hiển thị từ dữ liệu đã có; không thay đổi Firestore schema, Rules, quyền truy cập hoặc quy trình deploy.
