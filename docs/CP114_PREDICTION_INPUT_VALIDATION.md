# CP114 — Prediction Input Validation & Abstention Gate

## Mục tiêu
Đóng khoảng trống được ghi nhận trong CP113: kiểm tra đầu vào của kịch bản dự báo trước khi tính toán, không tạo kết quả từ dữ liệu thiếu, không hữu hạn hoặc ngoài miền.

## Quy tắc kiểm tra
- Điểm hiện tại và mốc tham chiếu: số hữu hạn trong [0, 10].
- SCI, MAS, CSL, CRI, GVI, BDI, FRI: số hữu hạn trong [0, 100].
- Tỷ lệ hoàn thành kế hoạch: số hữu hạn trong [0, 100].
- Bảy chiều Cognitive phải được đánh dấu available từ nguồn; ô số 0 kỹ thuật không được tính là một phép đo.
- Giá trị 0 được giữ hợp lệ khi có bằng chứng là giá trị đã quan sát.
- studyHoursPerWeek được ghi nhận nhưng không tham gia công thức; UI/test phải tiếp tục công khai giới hạn này.
- Đầu vào BLOCKED không chạy Prediction, Simulation hoặc Optimization. Không thay missing bằng 0, không tự clamp đầu vào học sinh.

## Thay đổi
- Thêm predictionValidation.ts và audit cla-prediction-input-v1.
- Prediction engine từ chối input không hợp lệ bằng RangeError; Lumen thực hiện kiểm tra trước và chuyển sang trạng thái chưa đủ dữ liệu thay vì làm vỡ giao diện.
- NOESIS hiển thị lý do chặn và cảnh báo đầu vào.
- Không thay đổi công thức, trọng số, ngưỡng rủi ro, target prototype, Firestore schema/Rules, auth hoặc dữ liệu học sinh.
- Không huấn luyện, tải hoặc promote model ML; không tạo xác suất, confidence hay claim hiệu quả.

## Kiểm thử
- npm run test:prediction-safety
- npm test
- npm run build

## Giới hạn nghiệm thu
CI xanh chỉ xác nhận contract phần mềm và build. Chưa có outcome cohort học sinh CLA đủ điều kiện; chưa có temporal/participant holdout trên dữ liệu CLA. Vì vậy dự báo production vẫn là RULE_BASED_SCENARIO / NOT_CALIBRATED.

## Execution record
- Implemented on main; commit SHA and CI result are recorded after verification.
- No Vercel deployment requested or authorized.
