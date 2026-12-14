import { nationalCutoffs } from "../../../lib/nationalAdmissionRegistry";
import { summarizeAtlasEvidence } from "../../../lib/atlasEvidenceOverview";

const steps = [
  { step: "01", name: "Khám phá ngành", note: "Bắt đầu từ sở thích, hoạt động yêu thích và môn học", href: "/atlas/recommendations" },
  { step: "02", name: "Kiểm tra trường và tuyển sinh", note: "Đối chiếu ngành, phương thức, năm áp dụng và nguồn chính thức", href: "/atlas/vietnam" },
  { step: "03", name: "Chọn tổ hợp và nguyện vọng", note: "Kiểm tra môn học rồi chuẩn bị các phương án của bạn", href: "/atlas/subjects#atlas-nguyen-vong-nhap" },
] as const;

/** Display only provenance-based inventory, not an index of every university. */
export default function AtlasEvidenceJourney() {
  const years = summarizeAtlasEvidence(nationalCutoffs);
  const maxRecords = Math.max(1, ...years.map((item) => item.records));
  const total = years.reduce((sum, item) => sum + item.records, 0);
  return (
    <section className="cla-atlas-journey" aria-labelledby="cla-atlas-journey-title">
      <div className="cla-atlas-journey-heading">
        <div>
          <span className="cla-ux-kicker">ATLAS · ĐỌC NGUỒN TRƯỚC KHI QUYẾT ĐỊNH</span>
          <h2 id="cla-atlas-journey-title">Ba bước để chọn ngành và trường</h2>
          <p>Bắt đầu bằng điều bạn quan tâm, kiểm tra thông tin tuyển sinh, rồi mới lập phương án. Điểm chuẩn không tạo ra xác suất đỗ.</p>
        </div>
      </div>
      <nav aria-label="Hành trình tra cứu Atlas" className="cla-atlas-journey-steps">
        {steps.map(({ step, name, note, href }) => (
          <a key={step} href={href} className="cla-atlas-journey-step">
            <span className="cla-atlas-journey-index">{step}</span>
            <strong>{name}</strong>
            <small>{note}</small>
            <span className="cla-atlas-journey-arrow" aria-hidden="true">↗</span>
          </a>
        ))}
      </nav>
      <details className="cla-atlas-secondary-tools">
        <summary><strong>Các mục tra cứu thêm</strong><span>So sánh trường · nguồn · học bổng · du học · lịch thi</span><span aria-hidden="true">＋</span></summary>
        <nav aria-label="Công cụ bổ trợ ATLAS">
          <a href="/atlas/compare">So sánh trường và ngành</a>
          <a href="/atlas/sources">Tra cứu nguồn chính thức</a>
          <a href="/atlas/scholarships">Học bổng</a>
          <a href="/atlas/study-abroad">Du học</a>
          <a href="/atlas/joint">Liên kết quốc tế tại Việt Nam</a>
          <a href="/student/exams#cla-exam-reminders">Lịch thi cá nhân</a>
        </nav>
      </details>
      <div className="cla-atlas-evidence-summary" aria-labelledby="cla-atlas-evidence-title">
        <div className="cla-atlas-evidence-intro">
          <span className="cla-ux-kicker">DỮ LIỆU HIỆN CÓ</span>
          <h3 id="cla-atlas-evidence-title">Bản ghi điểm công bố theo năm</h3>
          <p>Đếm bản ghi đã đưa vào kho của ứng dụng, không phải số trường toàn quốc. Năm có nhiều bản ghi hơn không có nghĩa tuyển sinh rộng hơn.</p>
          <strong className="cla-atlas-evidence-total">{total.toLocaleString("vi-VN")} <small>bản ghi của ba năm</small></strong>
        </div>
        <div className="cla-atlas-evidence-years" aria-label="Số bản ghi điểm đã nhập trong kho theo từng năm">
          {years.map((item) => (
            <div className="cla-atlas-evidence-year" key={item.year}>
              <div className="cla-atlas-evidence-year-caption"><strong>{item.year}</strong><span>{item.records} bản ghi · {item.universities} trường</span></div>
              <div className="cla-atlas-evidence-track" role="img" aria-label={`${item.year}: ${item.records} bản ghi, ${item.universities} trường; so sánh số bản ghi, không so sánh điểm`}>
                <i style={{ width: `${(item.records / maxRecords) * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="cla-atlas-evidence-note">Dữ liệu theo năm có thể thiếu; từng nguồn phải được mở và kiểm tra lại trước khi sử dụng. <a href="/atlas/sources">Tra cứu nguồn chính thức</a> · <a href="/atlas/vietnam">Tuyển sinh Việt Nam</a>.</p>
        </div>
      </div>
    </section>
  );
}
