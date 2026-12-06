# CP119 — End-to-End Student Decision Path

## Mục tiêu
Kiểm tra một luồng xuyên phân hệ theo đúng trọng tâm báo cáo: hồ sơ/bảng điểm ORIGO → phân tích NOESIS → khám phá tổ hợp/ngành/trường ATLAS → chiến lược PRONOIA.

## Luồng kiểm chứng
- Tạo hồ sơ bảng điểm 6 học kỳ với điểm hoàn chỉnh ở cùng học kỳ.
- ORIGO/Seed adapter chọn học kỳ mới nhất có tổ hợp đầy đủ; không trộn điểm qua học kỳ.
- ATLAS đối chiếu điểm trường theo tổ hợp D01 với chương trình PTIT 2026; điểm học bạ chỉ là evidence khám phá, không phải điểm thi THPT.
- Kết quả ATLAS giữ eligibility = NOT_EVALUATED, probability = null, careerFitScore = null.
- PRONOIA tạo T0 snapshot mô tả khoảng cách kế hoạch; predictedOutcome và calibratedProbability vẫn null.
- Student handoff điều hướng học sinh tới NOESIS, sau đó có liên kết khám phá ATLAS và lập chiến lược PRONOIA.

## Kiểm thử
- npm run test:cp119:decision-path
- npm test
- npm run build

## Giới hạn
Đây là integration contract trên fixture tổng hợp, không phải kiểm thử tài khoản Firebase thật, không xác nhận điểm chuẩn trực tiếp tại mọi trường, không đánh giá xác suất trúng tuyển và không thay thế browser QA.
No Firebase schema/Rules, authentication, live student records or Vercel deployment are changed.
