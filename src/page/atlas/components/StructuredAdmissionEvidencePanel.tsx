import { eligibilityCriteria, historicalAwardEvidence, tuitionEvidence, tuitionStatusLabel } from '../../../data/structuredAdmissionEvidence';
import type { AdmissionYear } from '../../../data/officialAdmissionSources';
import EligibilityComparisonPanel from './EligibilityComparisonPanel';

/** Read-only provenance view; never writes the student's profile or budget. */
export default function StructuredAdmissionEvidencePanel({year}:{year:AdmissionYear}) {
  const fees=tuitionEvidence.filter(r=>r.cohortYear===year);
  const criteria=eligibilityCriteria.filter(r=>r.admissionYear===year);
  const awards=historicalAwardEvidence.filter(r=>r.cohortYear===year);
  return <section className="cla-source-coverage" id="atlas-structured-evidence" aria-labelledby="atlas-structured-evidence-title">
    <h2 id="atlas-structured-evidence-title">Học phí và điều kiện có nguồn — {year}</h2>
    <p className="cla-source-caution">Dữ liệu thí điểm độc lập với bộ lọc ngành và phương thức ở trên. Chỉ hiển thị đúng khóa tuyển; không tự xác nhận đủ điều kiện, không chuyển học phí hay học bổng vào ngân sách.</p>
    {fees.length>0 ? <><h3>Học phí có nguồn — khóa {year}</h3><ul className="cla-institution-directory">{fees.map(r=><li key={r.id}>
      <strong>{r.institutionLabel} · {r.programmeLabel} ({r.programme}) · {r.academicStartYear}–{r.academicStartYear+1}</strong>
      <small>{r.amount.toLocaleString('vi-VN')} đồng/năm học · {tuitionStatusLabel(r.status)} · Ngày rà soát: {r.reviewedOn}</small>
      <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">Nguồn học phí theo khóa ↗</a>
      <a href={'/pronoia/finance?tuitionEvidence='+encodeURIComponent(r.id)+'#cla-sourced-tuition-preview'}>Mở kịch bản chi phí tham khảo ↗</a>
    </li>)}</ul></> : <p>Chưa có bản ghi học phí có cấu trúc cho khóa tuyển {year} trong dữ liệu thí điểm.</p>}
    {criteria.length>0 ? <><h3>Điều kiện riêng đã trích xuất</h3><ul className="cla-institution-directory">{criteria.map(r=><li key={r.id}>
      <strong>{r.institutionId==='hvnh'?'Học viện Ngân hàng · '+r.method.replace('PTXT','PTXT '):'Đại học Quy Nhơn · Ngành đào tạo giáo viên'}</strong>
      <small>{r.label} · {r.locator} · Ngày rà soát: {r.reviewedOn}</small>
      <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">Xem toàn bộ quy định ↗</a>
    </li>)}</ul></> : <p>Chưa có điều kiện có cấu trúc cho năm này trong dữ liệu thí điểm.</p>}
    {criteria.length>0 && <EligibilityComparisonPanel key={year} year={year} />}
    {awards.length>0 && <><h3>Học bổng lịch sử — không phải đợt mở hiện tại</h3><ul className="cla-institution-directory">{awards.map(r=><li key={r.id}>
      <strong>UIT · Chương trình tiên tiến · {r.criterion}</strong><small>{r.slots} suất · {r.coveragePercent}% học phí học kỳ I năm học {r.academicStartYear}–{r.academicStartYear+1}</small>
      <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">Nguồn chính sách ↗</a>
    </li>)}</ul></>}
    <p className="cla-source-caution">Thiếu bản ghi không có nghĩa trường không công bố. Điều kiện riêng không thay thế toàn bộ đề án hoặc quy chế tuyển sinh.</p>
  </section>;
}
