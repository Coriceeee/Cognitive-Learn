import { useMemo, useState } from "react";
import { nationalAdmissionUnitSource } from "../../../data/nationalAdmissionUnits2026";
import StructuredAdmissionEvidencePanel from "./StructuredAdmissionEvidencePanel";
import { buildAdmissionNoticeWatch2027 } from "../../../data/admissionNoticeWatch2027";
import {
  admissionYearOptions, findOfficialUniversities, getAdmissionYearStatus, methodLabels, officialUniversities,
  type AdmissionMethodTag, type AdmissionYear,
} from "../../../data/officialAdmissionSources";
import {
  institutionDiscoverySource, institutionDiscoverySummary, searchInstitutions, foldInstitution,
  officialMoetDirectorySource, vocationalProgrammeCatalogSource,
} from "../../../lib/institutionDiscovery";
import {
  searchNationalAdmissionUnits, summarizeNationalAdmissionUnits,
} from "../../../lib/nationalInstitutionCatalog";

const methodOptions = Object.entries(methodLabels) as [AdmissionMethodTag, string][];

export default function OfficialAdmissionsExplorer() {
  const [year, setYear] = useState<AdmissionYear>(2027);
  const [field, setField] = useState("");
  const [method, setMethod] = useState<AdmissionMethodTag | "ALL">("ALL");
  const [compareAll, setCompareAll] = useState(true);
  const [directoryQuery, setDirectoryQuery] = useState("");
  const [directoryScope, setDirectoryScope] = useState<"ALL" | "REGISTRY_SOURCE" | "DISCOVERY_ONLY">("ALL");
  const [showAllDirectory, setShowAllDirectory] = useState(false);
  const [ministryQuery, setMinistryQuery] = useState("");
  const [noticeQuery, setNoticeQuery] = useState("");
  const [noticeScope, setNoticeScope] = useState<"ALL" | "PUBLISHED_NOTICE" | "PROVISIONAL_NOTICE" | "NOT_REVIEWED_IN_THIS_BATCH">("ALL");
  const [showAllNotices, setShowAllNotices] = useState(false);
  const noticeWatch = useMemo(() => buildAdmissionNoticeWatch2027(officialUniversities), []);
  const noticeRows = useMemo(() => {
    const q = foldInstitution(noticeQuery);
    return noticeWatch.rows.filter(row => (noticeScope === "ALL" || row.sourceStatus === noticeScope) &&
      (!q || foldInstitution(row.institutionName + " " + row.institutionId).includes(q)));
  }, [noticeWatch, noticeQuery, noticeScope]);
  const results = useMemo(() => findOfficialUniversities(field, year, method), [field, year, method]);
  const yearStatus = getAdmissionYearStatus(year);
  const directoryRows = useMemo(() => searchInstitutions(directoryQuery, directoryScope), [directoryQuery, directoryScope]);
  const directorySummary = useMemo(() => institutionDiscoverySummary(), []);
  const ministryRows = useMemo(() => searchNationalAdmissionUnits(ministryQuery), [ministryQuery]);
  const ministrySummary = useMemo(() => summarizeNationalAdmissionUnits(), []);
  return (
    <section className="cla-source-explorer" id="atlas-official-admissions" aria-labelledby="atlas-source-title">
      <div className="cla-explorer-heading">
        <span className="cla-eyebrow">ATLAS · NGUỒN TUYỂN SINH ĐÃ ĐỐI CHIẾU</span>
        <h2 id="atlas-source-title">Tra cứu tuyển sinh theo từng mùa 2024–2027</h2>
        <p>Chọn lĩnh vực và phương thức để tìm trường có nguồn trong kho CLA. Những ngành cụ thể, điểm chuẩn, chỉ tiêu và điều kiện từng tổ hợp phải đối chiếu ở đề án của chính trường theo từng năm; CLA chưa tự động suy ra xác suất đỗ.</p>
      </div>
      <p><a href="https://tuyensinh.moet.gov.vn/ts/thong-tin" target="_blank" rel="noopener noreferrer">Tra cứu danh mục cơ sở đào tạo toàn quốc trên cổng Bộ GD&amp;ĐT ↗</a> · Các trường chưa có trong CLA vẫn có thể tra cứu tại đây.</p>
      <p className="cla-source-caution" role="status">{yearStatus.message} {year === 2027 ? "Thông tin 2026 chỉ là dữ liệu lịch sử, không được tự động dùng thay điều kiện tuyển sinh 2027." : ""}</p>
      <div className="cla-explorer-filters">
        <label>Ngành / lĩnh vực muốn học
          <input type="search" value={field} placeholder="Ví dụ: CNTT, kỹ thuật, kinh doanh…" onChange={event => setField(event.target.value)} />
        </label>
        <label>Năm tham chiếu
          <select value={year} onChange={event => setYear(Number(event.target.value) as AdmissionYear)}>
            {admissionYearOptions.map(value => <option value={value} key={value}>{value}</option>)}
          </select>
        </label>
        <label>Phương thức xét tuyển
          <select value={method} onChange={event => setMethod(event.target.value as AdmissionMethodTag | "ALL")}>
            <option value="ALL">Tất cả phương thức</option>
            {methodOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {year === 2027 && <section className="cla-source-coverage" id="atlas-notice-watch-2027" aria-labelledby="atlas-notice-watch-title">
        <h2 id="atlas-notice-watch-title">Thông báo tuyển sinh 2027</h2>
        <p>Đã ghi nhận {noticeWatch.noticesLocated}/{noticeWatch.registryInstitutions} trường trong danh mục chọn lọc: {noticeWatch.publishedNotices} thông báo công bố và {noticeWatch.provisionalNotices} phương án dự kiến. Đây là các nguồn để bạn đọc trực tiếp, chưa phải dữ liệu đủ điều kiện xét tuyển trong CLA.</p>
        <p className="cla-source-caution">Thông báo có thể thay đổi; chỉ tiêu dự kiến không phải chỉ tiêu cuối cùng. Danh sách dưới đây tìm theo tên trường, không dùng bộ lọc phương thức ở trên và không được dùng để tính điểm hoặc xác suất trúng tuyển.</p>
        <div className="cla-explorer-filters">
          <label>Tìm trường có thông báo
            <input type="search" maxLength={120} value={noticeQuery} onChange={e => {setNoticeQuery(e.target.value);setShowAllNotices(false);}} placeholder="Ví dụ: Đồng Tháp, HUST, Y Dược…" />
          </label>
          <label>Trạng thái nguồn
            <select value={noticeScope} onChange={e => {setNoticeScope(e.target.value as typeof noticeScope);setShowAllNotices(false);}}>
              <option value="ALL">Tất cả trường đang theo dõi</option>
              <option value="PUBLISHED_NOTICE">Thông báo đã công bố</option>
              <option value="PROVISIONAL_NOTICE">Phương án dự kiến</option>
              <option value="NOT_REVIEWED_IN_THIS_BATCH">Chưa ghi nhận thông báo</option>
            </select>
          </label>
        </div>
        <p className="cla-source-count" role="status">{noticeRows.length} trường khớp bộ lọc thông báo.</p>
        <ul className="cla-institution-directory">
          {(showAllNotices ? noticeRows : noticeRows.slice(0,8)).map(row => <li key={row.institutionId}>
            <strong>{row.institutionName}</strong>
            <small>{row.sourceStatus === "PUBLISHED_NOTICE" ? "Thông báo đã công bố" : row.sourceStatus === "PROVISIONAL_NOTICE" ? "Phương án dự kiến" : "Chưa ghi nhận thông báo 2027"}{row.reviewedOn ? " · Ghi nhận nguồn: " + row.reviewedOn : ""}</small>
            <small>{row.note}</small>
            <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">{row.sourceStatus === "NOT_REVIEWED_IN_THIS_BATCH" ? "Kiểm tra cổng trường" : "Đọc thông báo gốc 2027"} ↗</a>
          </li>)}
        </ul>
        {noticeRows.length === 0 && <p className="cla-source-empty">Không có kết quả theo bộ lọc; không có nghĩa trường chưa công bố.</p>}
        {noticeRows.length > 8 && <button type="button" className="cla-study-jump" onClick={() => setShowAllNotices(v => !v)}>{showAllNotices ? "Thu gọn" : `Hiển thị toàn bộ ${noticeRows.length} trường`}</button>}
      </section>}
      <p className="cla-source-count" role="status">{results.length} / {officialUniversities.length} trường có nguồn phù hợp trong danh mục đã xác minh. Đây chưa phải danh mục toàn bộ các đại học Việt Nam.</p>
      <div className="cla-source-cards">
        {results.map(university => {
          const selected = university.years.find(item => item.year === year)!;
          return <article className="cla-source-card" key={university.id}>
            <div className="cla-source-card-head"><h3>{university.name}</h3><span>{university.region}</span></div>
            <p><strong>Lĩnh vực tham khảo:</strong> {university.fieldTags.join(" · ")}</p>
            <p><strong>Năm {year}:</strong> {selected.methodNotes}</p>
            {selected.methods.length > 0
              ? <div className="cla-source-tags" aria-label="Phương thức có trong nguồn"><span className="sr-only">Phương thức: </span>{selected.methods.map(tag => <span key={tag}>{methodLabels[tag]}</span>)}</div>
              : <p className="cla-source-caution">Chưa chuẩn hóa phương thức năm này — mở thông báo chính thức để kiểm tra.</p>}
            <div className="cla-source-links">
              <a href={selected.schemeUrl} target="_blank" rel="noopener noreferrer">Đề án / thông báo {year} ↗</a>
              {selected.cutoffUrl && <a href={selected.cutoffUrl} target="_blank" rel="noopener noreferrer">Điểm trúng tuyển {year} ↗</a>}
              <a href={university.portalUrl} target="_blank" rel="noopener noreferrer">Cổng tuyển sinh ↗</a>
              {university.applicationUrl && <a href={university.applicationUrl} target="_blank" rel="noopener noreferrer">Cổng hồ sơ (kiểm tra kỳ mở) ↗</a>}
            </div>
            <small className="cla-source-caution">Nguồn trường công bố; chưa đối chiếu riêng mã ngành / tổ hợp / điểm chuẩn trên hệ thống CLA. Cổng đăng ký có thể đóng khi hết mùa tuyển sinh.</small>
          </article>;
        })}
      </div>
      {results.length === 0 && <p className="cla-source-empty">Chưa có trường được xác minh cho bộ lọc này. Thử tìm lĩnh vực rộng hơn; không có kết quả không có nghĩa ngành/trường không tuyển.</p>}
      <StructuredAdmissionEvidencePanel year={year} />
      <section className="cla-source-coverage" id="atlas-ministry-unit-directory" aria-labelledby="atlas-ministry-unit-directory-title">
        <h2 id="atlas-ministry-unit-directory-title">Danh mục đơn vị tuyển sinh của Bộ GD&amp;ĐT</h2>
        <p>Bản sao danh mục cổng tuyển sinh Bộ GD&amp;ĐT ngày {nationalAdmissionUnitSource.sourceAsOf}: đã nhập <strong>{ministrySummary.snapshotEntries}/{ministrySummary.sourceReportedUnits} dòng đơn vị</strong>. Trong snapshot hiện có {ministrySummary.higherEducationUnits} đơn vị đại học/học viện, {ministrySummary.collegeUnits} đơn vị cao đẳng, {ministrySummary.unclassifiedUnits} đơn vị chưa phân loại và {ministrySummary.campusUnits} đơn vị được ghi nhận là cơ sở/phân hiệu.</p>
        <p className="cla-source-caution" role="note">{ministrySummary.snapshotEntries !== ministrySummary.sourceReportedUnits ? "Số dòng snapshot CLA chưa khớp tổng số công bố của nguồn." : ministrySummary.sourceComplete ? "Snapshot CLA đã nhập đủ dòng theo tổng số công bố của nguồn tại thời điểm chụp." : "Snapshot CLA đã nhập đủ số dòng theo tổng số công bố, nhưng chưa đối chiếu độc lập toàn bộ nguồn."} Tổng số của Bộ là số đơn vị tuyển sinh, không đồng nghĩa số trường độc lập. Có tên/mã trong danh mục không chứng minh trường đang tuyển một ngành hoặc phương thức cụ thể trong năm đang chọn. <a href={officialMoetDirectorySource.url} target="_blank" rel="noopener noreferrer">Mở danh mục gốc của Bộ ↗</a></p>
        <label>Tìm theo mã đơn vị hoặc tên cơ sở
          <input type="search" maxLength={120} value={ministryQuery} onChange={event => setMinistryQuery(event.target.value)} placeholder="Ví dụ: BKA, C05, dbdhss, YHB-THC…" />
        </label>
        <p className="cla-source-count" role="status">{ministryRows.length}/{ministrySummary.snapshotEntries} dòng trong snapshot khớp tìm kiếm.</p>
        <ul className="cla-institution-directory">
          {ministryRows.map(row => <li key={row.id}>
            <strong>{row.name}</strong>
            <small>Mã đơn vị Bộ: {row.code} · STT nguồn: {row.sourceRow}</small>
            <small>{row.educationLevel === "HIGHER_EDUCATION" ? "Đại học / học viện" : row.educationLevel === "COLLEGE" ? "Cao đẳng" : "Chưa phân loại trình độ"} · {row.unitKind === "INSTITUTION" ? "Cơ sở đào tạo" : row.unitKind === "CAMPUS" ? "Cơ sở / phân hiệu" : "Chưa xác định loại đơn vị"}</small>
            {row.parentCode && <small>Mã đơn vị mẹ được ghi nhận trong snapshot: {row.parentCode}</small>}
            <small>Chỉ xác nhận có tên trong nguồn Bộ · chưa xác minh ngành tuyển sinh theo năm.</small>
          </li>)}
        </ul>
        {ministryRows.length === 0 && <p className="cla-source-empty">Không tìm thấy mã hoặc tên trong {ministrySummary.snapshotEntries} dòng snapshot hiện có. Điều này không có nghĩa đơn vị không nằm trong danh mục đầy đủ của Bộ.</p>}
      </section>
      <section className="cla-source-coverage" id="atlas-institution-directory" aria-labelledby="atlas-institution-directory-title">
        <h2 id="atlas-institution-directory-title">Danh mục cơ sở đại học đang đối chiếu</h2>
        <p>Danh mục này có {directorySummary.surveyEntries} tên cơ sở từ khảo sát Bộ GD&amp;ĐT tại thời điểm {institutionDiscoverySource.asOf}; {directorySummary.explicitlyLinked} tên đã được liên kết tường minh với registry nguồn của CLA, {directorySummary.discoveryOnly} tên mới ở mức phát hiện. Đây là danh sách khảo sát một phần, không phải mẫu số toàn quốc và không bao gồm đầy đủ các trường cao đẳng.</p>
        <p><a href={institutionDiscoverySource.url} target="_blank" rel="noopener noreferrer">{institutionDiscoverySource.label} ↗</a>. Danh sách được chép từ văn bản PDF; chưa có xác minh trực quan từng trang và không được dùng như mã trường hay bằng chứng tuyển sinh.</p>
        <p>Cổng tuyển sinh Bộ GD&amp;ĐT hiển thị tổng số <strong>{officialMoetDirectorySource.reportedUnits} đơn vị</strong> tại thời điểm {officialMoetDirectorySource.asOf}. CLA đã nhập {ministrySummary.snapshotEntries} dòng từ snapshot nguồn; chưa xác minh độc lập từng định danh hoặc tình trạng pháp lý. <a href={officialMoetDirectorySource.url} target="_blank" rel="noopener noreferrer">Mở danh mục chính thức của Bộ ↗</a></p>
        <p>Đối với trường cao đẳng và giáo dục nghề nghiệp, cần đối chiếu mã ngành/nghề theo <a href={vocationalProgrammeCatalogSource.url} target="_blank" rel="noopener noreferrer">{vocationalProgrammeCatalogSource.name}</a>, có hiệu lực từ {vocationalProgrammeCatalogSource.effectiveFrom}; không tự động dùng mã ngành cũ nếu chưa có bảng chuyển đổi.</p>
        <div className="cla-explorer-filters">
          <label>Tìm cơ sở đào tạo
            <input type="search" value={directoryQuery} onChange={event=>{setDirectoryQuery(event.target.value);setShowAllDirectory(false);}} placeholder="Tên trường hoặc tên đại học vùng…" />
          </label>
          <label>Trạng thái trong CLA
            <select value={directoryScope} onChange={event=>{setDirectoryScope(event.target.value as typeof directoryScope);setShowAllDirectory(false);}}>
              <option value="ALL">Tất cả cơ sở trong danh sách</option>
              <option value="REGISTRY_SOURCE">Đã có hồ sơ nguồn trong Atlas</option>
              <option value="DISCOVERY_ONLY">Mới phát hiện, cần đối chiếu</option>
            </select>
          </label>
        </div>
        <p className="cla-source-count" role="status">{directoryRows.length} / {directorySummary.entries} cơ sở khớp tìm kiếm. Mục “đã có hồ sơ nguồn” không có nghĩa mọi ngành và phương thức đã được xác minh.</p>
        <ul className="cla-institution-directory">
          {(showAllDirectory?directoryRows:directoryRows.slice(0,20)).map(row=><li key={row.id}>
            <strong>{row.name}</strong>
            <small>{row.status==="REGISTRY_SOURCE"?"Có hồ sơ nguồn trong Atlas; cần kiểm tra dữ liệu theo từng năm.":"Mới có tên trong danh sách khảo sát; chưa đối chiếu đầy đủ mã trường và dữ liệu tuyển sinh."}</small>
            {row.admissionCode&&<small>Mã đã đối chiếu: {row.admissionCode}</small>}
            {row.portal&&<a href={row.portal} target="_blank" rel="noopener noreferrer">Mở cổng trường ↗</a>}
          </li>)}
        </ul>
        {directoryRows.length>20&&<button type="button" className="cla-study-jump" onClick={()=>setShowAllDirectory(value=>!value)}>{showAllDirectory?"Thu gọn danh sách":`Hiển thị toàn bộ ${directoryRows.length} kết quả`}</button>}
        <p className="cla-source-caution">Các cơ sở chỉ có tên trong danh sách khám phá chưa được coi là đã có ngành, mã ngành, phương thức, tổ hợp, chỉ tiêu hoặc điểm chuẩn đã xác minh. Danh mục cao đẳng cần được đối chiếu từ một nguồn chính thức riêng.</p>
      </section>
      <div className="cla-compare-toggle">
        <label><input type="checkbox" checked={compareAll} onChange={event => setCompareAll(event.target.checked)} /> Hiển thị nguồn các năm của từng trường để so sánh thay đổi</label>
      </div>
      {compareAll && <div className="cla-source-compare" role="region" aria-label="Bảng đối chiếu theo năm" tabIndex={0}>
        <table><thead><tr><th scope="col">Trường</th>{admissionYearOptions.map(y => <th scope="col" key={y}>Năm {y}</th>)}</tr></thead><tbody>
          {results.map(u => <tr key={u.id}><th scope="row">{u.name}</th>{admissionYearOptions.map(y => {
            const record = u.years.find(item => item.year === y);
            return <td key={y}>{record ? <><a target="_blank" rel="noopener noreferrer" href={record.schemeUrl}>Xem văn bản năm {y}</a><small>{record.methods.length ? record.methods.map(tag => methodLabels[tag]).join(" · ") : "Cần đọc và chuẩn hóa đề án"}</small></> : "Chưa đối chiếu"}</td>;
          })}</tr>)}
        </tbody></table>
      </div>}
      <div className="cla-major-history-disclosure"><a href="/atlas/compare#atlas-decision-comparison">So sánh điểm cấp ngành 2024–2026 giữa các trường ↗</a><p>Dữ liệu điểm đã nhập không đại diện toàn bộ tuyển sinh Việt Nam. Chọn năm, mã xét tuyển, cơ sở và phương thức riêng trong bộ so sánh; không quy đổi các thang điểm khác nhau.</p></div>
      <p className="cla-source-footnote">Danh mục trường: nguồn đã ghi nhận trong kho Atlas; dữ liệu cấp ngành có nguồn riêng. Dữ liệu lịch sử chỉ để tham khảo; phương thức và ngưỡng năm sau có thể thay đổi. Đề án gốc của từng trường luôn có ưu tiên cao hơn thông tin tóm tắt trong CLA.</p>
    </section>
  );
}
