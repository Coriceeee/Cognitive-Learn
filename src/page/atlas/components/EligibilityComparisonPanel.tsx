import { useState } from 'react';
import { useAdmissionSession } from '../../seed/hooks/AdmissionSessionProvider';
import { fillMissingAdmissionInputs } from '../../../lib/admissionSessionState';
import { compareSelfReportedConditions, conditionOptions } from '../../../lib/structuredEligibilityComparison';
import type { ConditionField, SelfReportedConditions } from '../../../lib/structuredEligibilityComparison';
import type { CriterionContext } from '../../../data/structuredAdmissionEvidence';

const fieldLabels: Record<ConditionField, string> = {
  graduationYear: 'Năm tốt nghiệp THPT', examYear: 'Năm thi tốt nghiệp THPT',
  vsatYear: 'Năm thi V-SAT', wishRank: 'Thứ tự nguyện vọng ngành đào tạo giáo viên',
};
const contextLabel = (c: CriterionContext) => c.institutionId === 'hvnh'
  ? 'Học viện Ngân hàng · Chính quy · ' + c.method.replace('PTXT', 'PTXT ')
  : 'Đại học Quy Nhơn · Ngành đào tạo giáo viên';
const statusLabel = (status: string) => status === 'MATCHES_CHECKED_CONDITION' ? 'Khớp điều kiện đang kiểm tra'
  : status === 'DOES_NOT_MATCH_CHECKED_CONDITION' ? 'Không khớp điều kiện đang kiểm tra'
  : status === 'UNKNOWN' ? 'Thiếu hoặc không hợp lệ' : 'Không áp dụng';

/** Temporary worksheet: no profile, draft, storage, or network writes. */
export default function EligibilityComparisonPanel({year}: {year: number}) {
  const session = useAdmissionSession();
  return <EligibilityWorksheet key={session?.sessionKey ?? 'no-session'} year={year} session={session}/>;
}
function EligibilityWorksheet({year,session}:{year:number;session:ReturnType<typeof useAdmissionSession>}) {
  const options = conditionOptions(year);
  const [selected, setSelected] = useState('');
  const [inputs, setInputs] = useState<SelfReportedConditions>({});
  const [confirmed, setConfirmed] = useState(false);
  const option = options.find(o => o.id === selected);
  const result = option && confirmed ? compareSelfReportedConditions(option.context, inputs) : null;
  function clear() { setInputs({}); setConfirmed(false); }
  if (!options.length) return null;
  return <section id="atlas-eligibility-check" aria-labelledby="atlas-eligibility-check-title">
    <h3 id="atlas-eligibility-check-title">Đối chiếu điều kiện tuyển sinh {year}</h3>
    <p>Nhập thông tin tự khai hoặc giả định để kiểm tra từng điều kiện. Bạn có thể chủ động lấy thông tin đã xác nhận trong phiên ORIGO; không lấy điểm học bạ, lớp học hoặc nguyện vọng năm 2026 để suy ra dữ liệu năm 2027. Kết quả chỉ là tham khảo, không xác minh giấy tờ hay quyết định đủ điều kiện tuyển sinh.</p>
    <label>Chọn trường và phạm vi phương thức
      <select value={selected} onChange={event => {setSelected(event.target.value); clear();}}>
        <option value="">Chưa chọn phương thức</option>
        {options.map(o => <option key={o.id} value={o.id}>{contextLabel(o.context)}</option>)}
      </select>
    </label>
    {option && <div className="cla-explorer-filters">
      {session?.record && session.record.year===year && option.fields.some(field=>field!=='wishRank' && session.record?.values[field]!==undefined) &&
        <button type="button" onClick={()=>{setInputs(previous=>fillMissingAdmissionInputs(session.record,year,option.fields,previous));setConfirmed(false);}}>Điền ô trống từ ORIGO (tự khai)</button>}
      {option.fields.map(field => <label key={field}>{fieldLabels[field]}
        <input inputMode="numeric" maxLength={4} value={inputs[field] ?? ''}
          onChange={event => {setInputs(previous => ({...previous, [field]:event.target.value})); setConfirmed(false);}}
          placeholder={field === 'wishRank' ? 'Ví dụ: 3' : 'Ví dụ: 2027'} />
      </label>)}
      <button type="button" onClick={() => setConfirmed(true)}>Đối chiếu giả định</button>
      <button type="button" onClick={clear}>Xóa giả định</button>
    </div>}
    {result && <div aria-live="polite">
      <p>Đã đối chiếu {result.counts.checked} điều kiện riêng: {result.counts.matches} khớp, {result.counts.nonmatches} không khớp, {result.counts.unknown} thiếu dữ liệu.</p>
      <ul className="cla-institution-directory">{result.rows.map(({rule,status}) => <li key={rule.id}>
        <strong>{rule.label} — {statusLabel(status)}</strong>
        <small>{rule.locator} · Rà soát: {rule.reviewedOn} · Mã quy tắc: {rule.id}</small>
        <a href={rule.sourceUrl} target="_blank" rel="noopener noreferrer">Xem quy định gốc ↗</a>
      </li>)}</ul>
      <p>Không đánh giá tổng thể khả năng đủ điều kiện hoặc trúng tuyển, kể cả khi tất cả điều kiện đang kiểm tra đều khớp. Giá trị dự kiến không chứng minh sự kiện đã xảy ra. Không lưu thông tin vừa nhập tại ATLAS; dữ liệu chuyển từ ORIGO chỉ tồn tại trong phiên hiện tại.</p>
    </div>}
  </section>;
}
