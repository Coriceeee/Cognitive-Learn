# CP115 — Prediction Outcome Evidence Readiness Gate

## Mục tiêu
Tách rõ việc có pipeline ML khỏi việc có outcome hợp lệ để kiểm định mô hình dự báo trên học sinh CLA. CP115 không huấn luyện mô hình và không tạo metric khi chưa có dữ liệu nghiên cứu được phê duyệt.

## Intake contract
- Nguồn phải nằm trong vùng private, không commit raw cohort.
- Bắt buộc có cohort.csv và manifest.json đi cùng nhau, source SHA-256 khớp.
- Manifest phải xác nhận RESEARCH_ONLY / APPROVED_OBSERVATIONAL_ONLY, source, license, permission, instrument, protocol, retention, reviewer và ngày rà soát.
- Cần xác nhận rõ feature contract T0 và outcome contract T1; mọi feature phải có timestamp không muộn hơn T0.
- Mỗi participant pseudonym chỉ có một hàng trong cohort; không có raw name/email/UID.
- Outcome phải sau T0 trong cửa sổ 60–180 ngày; cohort train/calibration/test phải theo thời gian.
- Các ngưỡng số lượng 60/30/30 chỉ là engineering minimum, không phải power calculation.
- Synthetic/demo và benchmark quốc tế không thể thay cho outcome của học sinh CLA.

## Trạng thái hiện tại
- NOT_EVALUABLE: chưa có cohort quan sát CLA được phê duyệt trong private intake.
- metrics = null; modelPromotionAllowed = false.
- UCI/Hugging Face chỉ thuộc evidence class External và chỉ phục vụ feasibility; không đại diện học sinh THPT Việt Nam.
- Không có xác suất cá nhân, không có kết luận hiệu quả can thiệp hoặc nhân quả.

## Chạy kiểm tra
- npm run test:research:prediction-gate
- npm run research:prediction:readiness

Khi có nguồn thật, phải review quyền/consent/assent, retention, source hash, instrument equivalence và protocol trước khi chạy với --acknowledge-reviewed-source. READY_FOR_INDEPENDENT_REVIEW chỉ cho phép chuyển sang review độc lập; không tự động chạy model hoặc promote.

## Bất biến
Không thay đổi Firebase/Firestore/Auth, không tải raw cohort vào GitHub, không tự điền dữ liệu giả, không thay đổi prediction formula, không deploy Vercel.
