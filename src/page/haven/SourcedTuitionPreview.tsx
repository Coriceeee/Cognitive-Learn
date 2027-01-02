import { useState } from 'react';
import { tuitionEvidence, tuitionStatusLabel } from '../../data/structuredAdmissionEvidence';
import { buildSourcedTuitionScenario, findTuitionById, tuitionIdFromSearch } from '../../lib/sourcedTuitionScenario';
import type { TuitionScenarioAssumptions } from '../../lib/sourcedTuitionScenario';

const money = (value: number) => value.toLocaleString('vi-VN') + ' đ';

/** Separate read-only scenario. Neither selection nor preview calls the parent draft setter. */
export default function SourcedTuitionPreview({value}:{value:TuitionScenarioAssumptions}) {
  const [selected, setSelected] = useState(() => typeof window === 'undefined' ? '' : tuitionIdFromSearch(window.location.search));
  const [confirmed, setConfirmed] = useState('');
  const evidence = findTuitionById(selected);
  const preview = confirmed && confirmed === selected ? buildSourcedTuitionScenario(confirmed, value) : null;
  return <section id="cla-sourced-tuition-preview" aria-label="Mô phỏng học phí có nguồn">
    <h3>Đối chiếu học phí có nguồn từ ATLAS</h3>
    <p>Thí điểm nhiều trường, chỉ áp dụng đúng khóa, mã chương trình và năm học được công bố. Không suy ra học phí khóa 2027 từ dữ liệu cũ. Mô phỏng dùng ngân sách, sinh hoạt, chi phí khác và mức biến động bạn nhập ở trên; không tính bất kỳ học bổng nào. Không thay đổi bản nháp tài chính.</p>
    <label>Chọn đúng khóa, chương trình và năm học
      <select value={selected} onChange={event => {setSelected(event.target.value);setConfirmed('');}}>
        <option value="">Chưa chọn nguồn</option>
        {tuitionEvidence.map(row => <option key={row.id} value={row.id}>{row.institutionLabel} · Khóa {row.cohortYear} · {row.programmeLabel} ({row.programme}) · {row.academicStartYear}–{row.academicStartYear+1}</option>)}
      </select>
    </label>
    {evidence && <p>{money(evidence.amount)}/năm học · {tuitionStatusLabel(evidence.status)} · Rà soát: {evidence.reviewedOn}. <a href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">Xem nguồn gốc ↗</a></p>}
    <button type="button" disabled={!evidence} onClick={() => setConfirmed(selected)}>Xác nhận xem kịch bản tham khảo</button>
    {preview?.status === 'INCOMPLETE_OR_INVALID_INPUT' && <p role="status">Cần nhập ngân sách, sinh hoạt và chi phí khác hợp lệ. Trần học phí có thể để trống; số 0 chỉ dùng khi đã biết khoản đó bằng 0.</p>}
    {preview?.status === 'READY' && <div aria-live="polite">
      <p><strong>Chi phí trước hỗ trợ: {money(preview.total)}</strong> · Trần học phí: {preview.tuitionCapStatus === 'UNKNOWN' ? 'Chưa đặt' : preview.tuitionCapStatus === 'WITHIN' ? 'Trong trần' : 'Vượt trần'}</p>
      <ul>{preview.rows.map(row => <li key={row.id}>{row.id === 'stress' ? 'Chi phí khác và sinh hoạt tăng theo giả định' : 'Kịch bản cơ sở'}: {money(row.net)} · {row.remaining >= 0 ? 'Còn' : 'Thiếu'} {money(Math.abs(row.remaining))}</li>)}</ul>
      <p>Mã nguồn dữ liệu: {preview.evidence.id} · {preview.evidenceVersion} · {preview.budgetEngineVersion}. Đây là kết quả tính toán tham khảo, không phải học phí xác nhận hay quyết định đủ điều kiện nhập học. Kịch bản này không được ghi vào bản nháp.</p>
    </div>}
  </section>;
}
