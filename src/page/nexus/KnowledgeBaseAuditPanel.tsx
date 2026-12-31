import { lazy, Suspense, useState } from "react";

const NationalIdentityReviewPanel = lazy(() => import("./NationalIdentityReviewPanel"));
const VocationalAuditCP153 = lazy(() => import("./VocationalAuditCP153"));
const NationalDirectoryAuditCP152 = lazy(() => import("./NationalDirectoryAuditCP152"));
import { claKnowledgeAuditSnapshot as snapshot } from "../../data/claKnowledgeAuditSnapshot";
import { buildAdmissionEvidenceCoverage } from "../../lib/admissionEvidenceCoverage";
import { summarizeNationalAdmissionUnits } from "../../lib/nationalInstitutionCatalog";
import { officialAdmissionRegistryMeta } from "../../data/officialAdmissionSources";
import "./knowledgeBaseAuditPanel.css";

const labels: Record<string,string> = {
  NO_USABLE_CONTENT_EVIDENCE: "Chưa có chứng cứ nội dung sử dụng được",
  HASH_PRESENT_LENGTH_UNKNOWN: "Có hash, chưa biết kích thước nội dung",
  NONEMPTY_PAYLOAD_HASH_PRESENT: "Có hash và kích thước khác 0",
  EMPTY_CONTENT: "Nội dung rỗng", HASH_UNAVAILABLE: "Thiếu hash hợp lệ",
  FETCH_FAILED: "Không nhận được phản hồi HTTP", NOT_FOUND_OR_GONE: "Không tìm thấy / đã gỡ",
  HTTP_CLIENT_OR_CUSTOM_ERROR: "Lỗi HTTP / mã tùy biến", HTTP_200: "HTTP 200",
  ACCESS_RESTRICTED: "Truy cập bị hạn chế", RATE_LIMITED: "Giới hạn tần suất", SERVER_ERROR: "Lỗi máy chủ",
  PRESENT: "Có hash", MISSING: "Thiếu hash", EMPTY_PAYLOAD_HASH: "Hash nội dung rỗng", INVALID: "Hash không hợp lệ",
};
const label = (value:string) => labels[value] || value;
const safeUrl = (value:string) => {try {const u=new URL(value);return u.protocol==="https:"||u.protocol==="http:"?u.href:null;}catch{return null;}};
export default function KnowledgeBaseAuditPanel(){
  const [filter,setFilter]=useState("issues");
  const [query,setQuery]=useState("");
  const catalog=summarizeNationalAdmissionUnits();
  const coverage=buildAdmissionEvidenceCoverage();
  const rows=snapshot.rows.filter(r=>(filter==="all"|| (filter==="issues"?r.status!==200||r.integrity!=="NONEMPTY_PAYLOAD_HASH_PRESENT":r.status!==200)) && r.url.toLowerCase().includes(query.trim().toLowerCase()));
  return <section id="atlas-kb-audit" className="cla-kb-audit" aria-labelledby="cla-kb-title">
    <header><h2 id="cla-kb-title">Kiểm toán Knowledge Base (Admin)</h2><p>Ảnh chụp dữ liệu trong mã nguồn · Chỉ đọc · Không phải kiểm chứng trực tuyến.</p></header>
    <div className="cla-kb-metrics">
      <div><strong>{snapshot.totalSources}</strong><span>URL theo dõi</span></div>
      <div><strong>{snapshot.http200}</strong><span>HTTP 200 (không phải đã xác minh)</span></div>
      <div><strong>{snapshot.nonHttp200}</strong><span>URL không trả HTTP 200</span></div>
      <div><strong>{catalog.snapshotEntries}/{catalog.sourceReportedUnits}</strong><span>Dòng danh mục Bộ tại snapshot</span></div>
    </div>
    <p>Danh mục Bộ: {catalog.sourceComplete?"Đủ theo nguồn snapshot":"Chưa đầy đủ theo nguồn snapshot"}. Không phải tổng số trường Việt Nam. Danh mục chọn lọc: {officialAdmissionRegistryMeta.version}; rà soát ngày {officialAdmissionRegistryMeta.lastReviewedAt}.</p>
    <Suspense fallback={<p role="status" aria-busy="true">Đang tải hàng đợi đối chiếu bốn nguồn...</p>}><NationalIdentityReviewPanel /></Suspense>
    <Suspense fallback={<p role="status" aria-busy="true">Đang tải danh mục quốc gia...</p>}><NationalDirectoryAuditCP152 /></Suspense>
    <Suspense fallback={<p role="status" aria-busy="true">Đang tải danh mục giáo dục nghề nghiệp...</p>}><VocationalAuditCP153 /></Suspense>
    <h3>Độ phủ minh chứng theo năm (danh mục chọn lọc)</h3>
    <div className="cla-kb-scroll"><table><thead><tr><th>Năm</th><th>Cơ sở</th><th>Có nguồn</th><th>Phương thức đã rà soát</th><th>Điểm chuẩn</th><th>Chương trình</th><th>Tổ hợp</th></tr></thead><tbody>{coverage.summary.map(r=><tr key={r.year}><td>{r.year}</td><td>{r.registryInstitutions}</td><td>{r.institutionsWithSources ?? "Chưa đánh giá"}</td><td>{r.methodsReviewed ?? "Chưa đánh giá"}</td><td>{r.institutionsWithCutoffs ?? "Chưa đánh giá"}</td><td>{r.institutionsWithProgrammes ?? "Chưa đánh giá"}</td><td>{r.institutionsWithCombinationEvidence ?? "Chưa đánh giá"}</td></tr>)}</tbody></table></div>
    <p>Thiếu dữ liệu nội bộ không có nghĩa trường chưa công bố. Không suy diễn dữ liệu 2027 từ năm trước.</p>
    <h3>Hàng đợi kiểm tra nguồn</h3>
    <div className="cla-kb-filters"><label>Trạng thái <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="issues">Cần xem xét nội dung</option><option value="non200">Không HTTP 200</option><option value="all">Tất cả nguồn</option></select></label><label>Tìm URL <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên miền hoặc đường dẫn"/></label></div>
    <p>{rows.length}/{snapshot.totalSources} nguồn. Việc xác minh nội dung và phê duyệt xuất bản chưa được công cụ này đánh giá.</p>
    <div className="cla-kb-scroll"><table><thead><tr><th>Nguồn</th><th>HTTP</th><th>Thu thập</th><th>Toàn vẹn</th><th>Hash</th><th>Byte</th><th>Thời điểm thu thập</th></tr></thead><tbody>{rows.map(r=>{const href=safeUrl(r.url);return <tr key={r.url}><td>{href?<a href={href} target="_blank" rel="noopener noreferrer">{r.url}</a>:r.url}</td><td>{r.status??"—"}</td><td>{label(r.transport)}</td><td>{label(r.integrity)}</td><td title={r.contentHash??undefined}>{label(r.hashState)}</td><td>{r.contentLength??"Chưa ghi nhận"}</td><td>{r.retrievedAt??"Chưa ghi nhận"}</td></tr>})}</tbody></table></div>
    <p className="cla-kb-fingerprint">SHA-256 của tệp baseline: <code>{snapshot.inputSha256}</code></p>
  </section>;
}
