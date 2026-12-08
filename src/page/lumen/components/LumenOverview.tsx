type Props = {
  fullName: string;
  targetMajor: string;
  targetUniversity: string;
  overallScore: number;
  scoreAvailable?: boolean;
};

export default function LumenOverview({
  fullName,
  targetMajor,
  targetUniversity,
  overallScore,
  scoreAvailable = true,
}: Props) {
  return (
    <section className="lumen-overview-card" aria-labelledby="noesis-overview-title">
      <div className="lumen-overview-copy">
        <span className="lumen-eyebrow">NOESIS · PHÂN TÍCH HỌC TẬP</span>
        <p className="lumen-overview-greeting">Xin chào, {fullName || "bạn"}.</p>
        <h1 id="noesis-overview-title">Hiểu kết quả học tập. Biết bước tiếp theo.</h1>
        <p>NOESIS dùng thông tin bạn nhập trong ORIGO để tính 7 chỉ báo thử nghiệm. Bạn có thể xem nguồn, cách tính và giới hạn của từng chỉ báo.</p>
        <div className="lumen-overview-next">
          <a className="lumen-overview-start" href="/noesis/indices">Xem giải thích 7 chỉ báo <span aria-hidden="true">↗</span></a>
        </div>
        <div className="lumen-overview-tags" aria-label="Định hướng hiện tại từ hồ sơ ORIGO">
          <div className="lumen-overview-tag">
            <span>Ngành quan tâm</span>
            <strong>{targetMajor || "Chưa chọn ngành"}</strong>
          </div>
          <div className="lumen-overview-tag">
            <span>Trường dự kiến</span>
            <strong>{targetUniversity || "Chưa chọn trường"}</strong>
          </div>
        </div>
      </div>
      <div className="lumen-score-orb" aria-label="Chỉ số tổng hợp thử nghiệm">
        <small>Chỉ số tổng hợp thử nghiệm</small>
        <strong>{scoreAvailable ? Math.round(overallScore) : "—"}</strong>
        <span>{scoreAvailable ? "Không phải IQ hay xác suất trúng tuyển" : "Chưa đủ dữ liệu"}</span>
      </div>
    </section>
  );
}
