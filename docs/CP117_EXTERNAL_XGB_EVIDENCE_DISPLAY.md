# CP117 — XGBoost External Evidence Display Contract

## Mục tiêu
Đồng bộ schema và giao diện NOESIS evidence với CP116, để báo cáo aggregate có thể hiển thị Ridge, Random Forest và XGBoost sau khi được con người rà soát.

## Thay đổi
- Bổ sung xgb_academic và xgb_plus_behavior vào schema validator.
- Bổ sung paired behavior-increment và CI 95% signature bootstrap cho XGBoost.
- Thêm nhãn XGBoost vào UI bằng chứng nghiên cứu.
- Structural validation kiểm tra cả ba model families; không suy ra scientific validity từ JSON hợp lệ.

## Bất biến
- Không commit/publish public/research/uci-ml-evidence.json trong CP117.
- UI tiếp tục hiển thị trạng thái chưa có báo cáo nếu chưa có file public được duyệt.
- External benchmark chỉ là feasibility trên dữ liệu Bồ Đào Nha; không đại diện học sinh Việt Nam/CLA.
- Không có individual prediction, admission probability, causal claim hoặc production model promotion.
- Không deploy Vercel.

## Kiểm thử
- npm run test:cp33:external-ml
- npm test
- npm run build
