# CP113 — Prediction Model Evidence & Disclosure

## Mục tiêu
Làm rõ bản chất thật của kịch bản dự báo đang chạy trong Lumen, không trình bày công thức heuristic như mô hình ML đã huấn luyện hoặc dự báo đã kiểm định.

## Đã triển khai
- Hiển thị model version, result kind và calibration status.
- Công khai mốc targetScore 9.0/10 đang được Lumen dùng cố định trong prototype; đây không phải mục tiêu cá nhân do học sinh xác nhận.
- Hiển thị phần giải thích và limitations ngay trong giao diện Lumen.
- Công khai studyHoursPerWeek được thu thập nhưng không tham gia công thức hiện tại.
- Bổ sung regression xác nhận thay đổi số giờ học không làm thay đổi predictedScore/improvement của engine hiện hành.

## Bất biến
- Không thay đổi trọng số, công thức dự báo, risk thresholds hoặc simulation utility.
- Không gọi engine hiện tại là ML/XGBoost đã kiểm định.
- Không gọi goalGapReadinessIndex là xác suất.
- Không diễn giải studyHoursPerWeek như biến có tác động trong công thức.
- Không thay đổi Firebase, Firestore schema/Rules, auth hoặc dữ liệu người dùng.

## Kiểm thử
- `npm run test:prediction-safety`
- `npm test`
- `npm run build`

## Giới hạn còn lại
- Cần một trường mục tiêu điểm do học sinh xác nhận trước khi thay mốc prototype 9.0.
- Cần dữ liệu outcome có đồng thuận, split theo học sinh/thời gian, baseline, MAE/RMSE và calibration trước mọi tuyên bố hiệu năng.
- Benchmark VNHSGE là benchmark trả lời câu hỏi thi, không phải dữ liệu học sinh để huấn luyện/kiểm định dự báo điểm học tập.
- Không có bằng chứng nhân quả về hiệu quả can thiệp từ kịch bản hiện tại.


## Execution record
- Implemented directly on `main` in commit `48cfafe839869caf012e146b3aa7fa11516d3be7`.
- GitHub Actions run `47485319347` passed prediction-safety contracts, full offline regression, TypeScript API checks and production build.
- Prediction formulas and coefficients were not changed; no ML accuracy or probability claim was introduced.
