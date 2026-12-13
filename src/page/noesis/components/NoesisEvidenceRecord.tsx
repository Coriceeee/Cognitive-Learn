import type { CognitiveResult } from "../../../engines/cognitive/cognitiveEngine.ts";
import { buildNoesisEvidenceRecord } from "../../../lib/noesisEvidenceRecord.ts";
import NoesisEvidenceArchivePanel from "./NoesisEvidenceArchivePanel";
import type { NoesisArchiveDataScope } from "../../../lib/noesisEvidenceArchive.ts";

type Props = { cognitive: CognitiveResult; uid?: string | null; dataScope?: NoesisArchiveDataScope | null };

function formatValue(value: number, unit: string) {
  const number = Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");
  return unit === "lần/tháng" ? `${number} lần/tháng` : unit === "%" ? `${number}%` : number;
}

export default function NoesisEvidenceRecord({ cognitive, uid = null, dataScope = null }: Props) {
  const record = buildNoesisEvidenceRecord(cognitive);
  const generatedAt = record.generatedAt
    ? new Date(record.generatedAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })
    : "Không có timestamp hợp lệ";

  return (
    <section className="lumen-guide noesis-evidence-record" aria-labelledby="noesis-evidence-record-title">
      <header className="lumen-guide-header">
        <div>
          <span className="lumen-eyebrow">NOESIS · EVIDENCE RECORD VIEWER</span>
          <h2 id="noesis-evidence-record-title">Hồ sơ giải thích kết quả</h2>
          <p>Một kết quả, một đường truy xuất: dữ liệu đầu vào → phép tính → yếu tố đóng góp → giới hạn. Bản xem này chỉ phản ánh vector đang có trong phiên hiện tại.</p>
        </div>
      </header>

      <div className="noesis-evidence-session-warning" role="note">
        <strong>Bản xem theo phiên · Chưa phải hồ sơ bất biến</strong>
        <p>Không lưu bản sao mới lên Firestore, không tạo snapshot ID giả và không coi nguồn tự khai báo là dữ liệu đã xác minh. Muốn có Evidence Record nghiên cứu bất biến cần snapshot, quyền xử lý và phiên bản dữ liệu được quản lý riêng.</p>
      </div>

      <div className="noesis-evidence-summary" aria-label="Tóm tắt hồ sơ minh chứng">
        <article>
          <span>Kết quả tổng hợp</span>
          <strong>{record.output.value === null ? "Chưa đủ dữ liệu" : `${record.output.value}/100`}</strong>
          <small>{record.output.status === "AVAILABLE" ? "Điểm proxy theo quy tắc hiện hành" : "Không diễn giải số 0 kỹ thuật thành kết quả"}</small>
        </article>
        <article>
          <span>Độ phủ dữ liệu</span>
          <strong>{record.coverage.available}/7</strong>
          <small>{record.coverage.percent}% chiều có dữ liệu hợp lệ · không phải độ chính xác</small>
        </article>
        <article>
          <span>Truy vết công thức</span>
          <strong>{record.output.traceStatus === "TRACE_MATCH" ? "Khớp" : record.output.traceStatus === "INCONSISTENT" ? "Chưa khớp" : "Chưa đủ dữ liệu"}</strong>
          <small>{record.output.traceStatus === "TRACE_MATCH" ? "Đối chiếu được các thành phần của điểm tổng hợp" : "Không hiển thị phân rã đóng góp khi chưa xác minh được"}</small>
        </article>
        <article>
          <span>Độ tin cậy</span>
          <strong>Chưa hiệu chuẩn</strong>
          <small>Không có xác suất hoặc confidence % được xác nhận</small>
        </article>
      </div>

      <section className="noesis-evidence-output" aria-labelledby="noesis-evidence-output-title">
        <div>
          <span className="lumen-eyebrow">01 · KẾT QUẢ VÀ YẾU TỐ ĐÓNG GÓP</span>
          <h3 id="noesis-evidence-output-title">{record.output.label}</h3>
          <p>{record.output.value === null
            ? "Chưa tạo điểm tổng hợp vì còn thiếu một hoặc nhiều chiều dữ liệu nền tảng."
            : "Điểm được tính bởi CognitiveEngine theo công thức tổng hợp đang áp dụng; đây không phải điểm năng lực đã kiểm định."}</p>
        </div>
        {record.factors.length > 0 ? (
          <div className="noesis-evidence-factor-list">
            {record.factors.map(factor => (
              <div className="noesis-evidence-factor" key={factor.code}>
                <span><strong>{factor.code}</strong><small>{factor.value} × {factor.weight.toFixed(2).replace(".", ",")}</small></span>
                <strong>{factor.contribution.toFixed(2).replace(".", ",")}</strong>
              </div>
            ))}
            <p>Đóng góp được tính từ trọng số production hiện tại. CRI có thể chứa lại SCI/MAS/CSL, vì vậy các yếu tố không độc lập và có phần đóng góp lặp.</p>
          </div>
        ) : (
          <p className="noesis-evidence-empty">Không hiển thị đóng góp thành phần vì trace chưa khớp hoặc chưa đủ dữ liệu. Không suy diễn đóng góp từ giá trị còn thiếu.</p>
        )}
      </section>

      <details className="noesis-evidence-details">
        <summary>02 · Snapshot đầu vào hiện tại ({record.coverage.available}/7 chiều có dữ liệu)</summary>
        <div className="noesis-evidence-index-list">
          {record.indices.map(index => (
            <article className="noesis-evidence-index" key={index.code}>
              <div className="noesis-evidence-index-head">
                <div><strong>{index.code} · {index.canonicalName}</strong><small>{index.statusLabel}</small></div>
                <strong>{index.value === null ? "Chưa có dữ liệu" : `${index.value}/100`}</strong>
              </div>
              <p><b>Nguồn:</b> {index.sourceLabel}</p>
              {index.fields.length > 0 ? (
                <ul className="noesis-evidence-fields">
                  {index.fields.map((field, position) => (
                    <li key={field.key + "-" + position}>
                      <span>{field.label} <code>{field.key}</code></span>
                      <strong>{formatValue(field.value, field.unit)}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="noesis-evidence-empty">{index.status === "MISSING" ? "Không có trường đầu vào hợp lệ trong vector hiện tại." : "Bản ghi này không lưu đủ metadata để tái dựng trường đầu vào."}</p>
              )}
              <p><b>Quy tắc:</b> {index.formula}</p>
              <p><b>Ghi chú:</b> {index.note}</p>
              <p><b>Xác minh nguồn:</b> Chưa có bằng chứng xác minh độc lập trong bản ghi này.</p>
              {index.researchOnlyInputs.length > 0 && <p><b>Biến nghiên cứu không được dùng trong production:</b> {index.researchOnlyInputs.join(", ")}</p>}
              <small className="noesis-evidence-code-ref">Mã nguồn: <code>{index.codeReference}</code></small>
            </article>
          ))}
        </div>
      </details>

      <details className="noesis-evidence-details">
        <summary>03 · Phiên bản và nguồn gốc xử lý</summary>
        <dl className="noesis-evidence-provenance">
          <div><dt>Engine</dt><dd>{record.engine.name}</dd></div>
          <div><dt>Phiên bản ánh xạ</dt><dd><code>{record.engine.mappingVersion}</code></dd></div>
          <div><dt>Phiên bản đặc tả</dt><dd><code>{record.engine.specificationVersion}</code></dd></div>
          <div><dt>Trạng thái khoa học</dt><dd>{record.engine.validationStatus}</dd></div>
          <div><dt>Thời điểm tạo vector</dt><dd>{generatedAt}</dd></div>
          <div><dt>Ý nghĩa timestamp</dt><dd>{record.generatedAtMeaning}</dd></div>
          <div><dt>Dataset version</dt><dd>Không được lưu cùng kết quả hiện tại</dd></div>
          <div><dt>Code commit hash</dt><dd>Không được lưu cùng kết quả hiện tại</dd></div>
          <div><dt>Snapshot ID / Record ID</dt><dd>Không có · không tự tạo ID thay thế</dd></div>
          <div><dt>Trạng thái lưu trữ</dt><dd>Chỉ xem trong phiên hiện tại · không persist</dd></div>
        </dl>
      </details>

      <details className="noesis-evidence-details">
        <summary>04 · Bất định, giới hạn và cách sử dụng an toàn</summary>
        <div className="noesis-evidence-limitations">
          <p><strong>Confidence:</strong> {record.uncertainty.explanation}</p>
          <p><strong>Xu hướng:</strong> Chưa kết luận từ một lần ghi nhận; trạng thái hiện tại là UNKNOWN.</p>
          <ul>{record.limitations.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>
      </details>

      <p className="noesis-evidence-footer">{record.coverage.meaning}</p>
      <NoesisEvidenceArchivePanel cognitive={cognitive} uid={uid} dataScope={dataScope} />
    </section>
  );
}
