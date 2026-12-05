import type { CognitiveResult } from "../../../engines/cognitive/cognitiveEngine";
import type { PredictionInputAudit, PredictionResult } from "../../../engines/prediction/predictionTypes";

type Props = { cognitive: CognitiveResult; prediction: PredictionResult | null; predictionAudit: PredictionInputAudit; };

export default function NoesisEvidenceLegend({ cognitive, prediction, predictionAudit }: Props) {
  const observed = cognitive.vector?.availableDimensions?.length
    ?? (cognitive.dimensions ?? []).filter(item => item.available === true && Number.isFinite(item.value)).length;
  const missing = cognitive.missingDimensions ?? cognitive.vector?.missingDimensions ?? [];
  const mappingVersion = cognitive.mappingVersion ?? cognitive.vector?.mappingVersion ?? "Chưa xác định";
  const calibration = prediction?.calibrationStatus === "NOT_CALIBRATED"
    ? "Chưa hiệu chuẩn bằng kết quả thực tế"
    : prediction ? String(prediction.calibrationStatus) : "Chưa có đầu ra";

  return (
    <section className="lumen-guide noesis-method-panel" aria-labelledby="noesis-method-title">
      <header className="lumen-guide-header">
        <div>
          <span className="lumen-eyebrow">NOESIS · NGUỒN VÀ MỨC ĐỘ BẰNG CHỨNG</span>
          <h2 id="noesis-method-title">Tách dữ liệu, phép tính và suy luận</h2>
          <p>{observed}/7 chiều có dữ liệu · Phiên bản ánh xạ: {mappingVersion}. Độ phủ cho biết dữ liệu hiện có, không phải độ chính xác.</p>
        </div>
      </header>
      <ol className="noesis-method-steps">
        <li className="noesis-method-step"><span className="noesis-method-step__index">01 · ĐẦU VÀO</span><strong>Hồ sơ nguồn</strong><p>Thông tin học tập, mục tiêu và hành vi được cung cấp trong ORIGO. Tự khai báo không tự trở thành dữ liệu đã xác minh.</p></li>
        <li className="noesis-method-step"><span className="noesis-method-step__index">02 · PHÉP TÍNH</span><strong>Bảy chỉ báo proxy</strong><p>SCI, MAS, CSL, CRI, GVI, BDI và FRI được tính theo quy tắc có phiên bản. Giá trị thiếu không được thay bằng 0.</p></li>
        <li className="noesis-method-step"><span className="noesis-method-step__index">03 · DIỄN GIẢI</span><strong>Nhận xét theo quy tắc</strong><p>Điểm mạnh, khoảng trống và gợi ý là suy luận từ dữ liệu hiện có; không phải chẩn đoán hay bằng chứng nhân quả.</p></li>
        <li className="noesis-method-step"><span className="noesis-method-step__index">04 · KỊCH BẢN</span><strong>{prediction ? "Kịch bản theo quy tắc" : "Chưa tạo kịch bản"}</strong>
          <p>{prediction
            ? `${prediction.modelVersion} · ${calibration}. Không phải dự báo ML đã kiểm định, không có xác suất hoặc khoảng tin cậy được hiệu chuẩn.`
            : "Đầu vào chưa qua cổng kiểm tra; hệ thống không thay dữ liệu thiếu bằng số 0 để tạo kết quả."}</p></li>
      </ol>
      <p className="noesis-method-footnote">{missing.length > 0 ? "Chưa có dữ liệu cho: " + missing.join(", ") + ". Không nhập số 0 để lấp ô trống." : "Các chiều hiện đều có giá trị được ghi nhận; điều này không đồng nghĩa với độ chính xác 100%."}</p>
      <details className="lumen-guide-details"><summary>{prediction ? "Giới hạn của kịch bản dự báo" : "Lý do chưa tạo kịch bản"}</summary>
        <ul>{prediction ? prediction.limitations.map((item, index) => <li key={index + "-" + item}>{item}</li>) : predictionAudit.errors.map((item, index) => <li key={index + "-" + item}>{item}</li>)}</ul>
        {predictionAudit.warnings.length > 0 && <p>{predictionAudit.warnings.join(" ")}</p>}
      </details>
    </section>
  );
}
