# CP116 — Pinned Hugging Face External ML Benchmark

## Mục tiêu
Thực sự chạy benchmark trên dữ liệu công khai đã pin revision, thay vì chỉ có fixture tổng hợp. Đây là nghiên cứu E_EXTERNAL về khả năng triển khai phương pháp, không phải kiểm định CLA hoặc học sinh Việt Nam.

## Nguồn và phạm vi
- Hugging Face: DElmazi/Student_Performance.
- Revision cố định: 85a4fba73197d748e4cfd445a5e9c2ed35ca4a21.
- License CC BY 4.0; attribution và citation của UCI được giữ trong manifest/report.
- Hai file: Math (395 rows) và Portuguese (649 rows), chạy riêng; không ghép vì không có participant key dùng để xác định trùng người giữa hai file.
- G3 là điểm cuối kỳ; UCI cảnh báo G3 tương quan mạnh với G1/G2. Vì vậy báo cáo phân biệt last_G2 baseline, academic-only và academic-plus-behavior.

## Mô hình và phương pháp
- Baseline: last G2.
- Mô hình: Ridge, Random Forest, XGBoost.
- Tập đặc trưng học lực: G1, G2, failures.
- Tập mở rộng: thêm studytime và activities.
- GroupShuffleSplit nhóm theo chữ ký predictor để ngăn trùng vector qua các split; đây không phải participant-level split.
- Tập calibration tách riêng; khoảng dự báo danh nghĩa 90% và coverage thực nghiệm được báo riêng.
- Seed và hyperparameters cố định; không tuning trên holdout.

## Workflow
Workflow riêng chạy khi benchmark code thay đổi hoặc được gọi thủ công. Nó tải dữ liệu vào vùng private tạm thời, xác minh revision/schema/count/hash, chạy baseline và ML comparison, sau đó chỉ upload:
- source manifest;
- Math aggregate;
- Portuguese aggregate;
- ML comparison aggregate.

Raw CSV không được commit hoặc upload. Không truyền kết quả lên public UI, không promote model.

## Giới hạn
- Hai trường ở Bồ Đào Nha; không đại diện Việt Nam.
- Không có participant ID và timestamp đặc trưng chính xác.
- Không đánh giá SCI/MAS/CSL, can thiệp CLA hoặc xác suất tuyển sinh.
- Không được dùng MAE/RMSE ở đây làm bằng chứng hiệu quả của Cognitive Learn.

## Kiểm thử
- npm run test:research:hf-ml-comparison
- npm run research:hf:external-benchmark

No Vercel deployment is part of CP116.
