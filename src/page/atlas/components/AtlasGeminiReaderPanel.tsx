import { pushAppNotice } from "../../../lib/appNotices";
import { useState } from "react";
import {
  extractAdmissionData,
  type GeminiAdmissionDraft,
} from "../../../lib/geminiAdmissionClient";

type AtlasGeminiReaderPanelProps = {
  onAddGeminiDraft: (draft: GeminiAdmissionDraft) => Promise<void>;
};

function getValue(value?: string | number) {
  if (value === undefined || value === null || value === "") {
    return "Chưa có dữ liệu";
  }

  return String(value);
}

function getArrayText(values?: string[]) {
  if (!Array.isArray(values) || values.length === 0) {
    return "Chưa có dữ liệu";
  }

  return values.join(", ");
}

export default function AtlasGeminiReaderPanel({
  onAddGeminiDraft,
}: AtlasGeminiReaderPanelProps) {
  const [universityName, setUniversityName] = useState("");
  const [draft, setDraft] = useState<GeminiAdmissionDraft | null>(null);
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleExtract() {
    const input = universityName.trim();

    if (!input) {
      setMessage("Nhập tên trường hoặc viết tắt trước đã.");
      return;
    }

    setLoading(true);
    setMessage("");
    setDraft(null);
    setRawText("");

    try {
      const result = await extractAdmissionData({
        universityName: input,
        sourceYear: new Date().getFullYear(),
      });

      if (!result.draft) {
        setMessage("Gemini chưa trả về dữ liệu tuyển sinh.");
        pushAppNotice({kind:"info", title:"Chưa có dữ liệu để phân tích", detail:"Gemini chưa trả về kết quả. Hãy thử lại hoặc kiểm tra tên trường."});
        return;
      }

      setDraft(result.draft);
      setRawText(result.rawText || "");
      pushAppNotice({kind:"success", title:"Đã hoàn tất tra cứu Atlas", detail:"Gemini đã trả bản nháp tuyển sinh. Hãy kiểm tra năm, ngành và nguồn gốc trước khi sử dụng."});

      setMessage(
        result.usedSearch
          ? "Đã lấy dữ liệu bằng Gemini Search. Kiểm tra link nguồn bên dưới."
          : "Đã lấy dữ liệu bằng Gemini. Nếu thiếu link nguồn, hãy thử lại hoặc đổi model có hỗ trợ search."
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
      pushAppNotice({kind:"error", title:"Tra cứu Atlas không thành công", detail:"Không thể nhận kết quả từ Gemini. Kiểm tra kết nối hoặc trạng thái API rồi thử lại."});
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveToAtlas() {
    if (!draft || loading) return;
    setLoading(true);
    try {
      await onAddGeminiDraft(draft);
      setMessage("Đã lưu bản nháp vào Atlas; trạng thái chờ xác minh.");
      pushAppNotice({kind:"success", title:"Đã lưu bản nháp tuyển sinh", detail:"Dữ liệu đã được lưu vào kho Atlas ở trạng thái chờ xác minh, không phải quy định đã duyệt."});
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể lưu dữ liệu tuyển sinh vào kho Atlas.");
      pushAppNotice({kind:"error", title:"Không lưu được dữ liệu Atlas", detail:"Kiểm tra kết nối và quyền truy cập, sau đó thử lại."});
    } finally { setLoading(false); }
  }

  return (
    <section className="atlas-gemini-panel compact">
      <span>GEMINI ADMISSION READER</span>
      <h2>Tìm dữ liệu tuyển sinh bằng AI</h2>
      <p>
        Nhập tên trường hoặc viết tắt như CTU, HCMUT, HUST, NEU. Gemini sẽ cố
        gắng trả về ngành, mã ngành, tổ hợp, phương thức, học phí và
        nguồn tuyển sinh trong nước. Du học quốc tế được tra trong phân hệ ATLAS Du học; học bổng có nguồn được tra cứu tại ATLAS và mô phỏng ngân sách nằm ở PRONOIA.
      </p>

      <div className="atlas-gemini-search">
        <input
          value={universityName}
          onChange={(event) => setUniversityName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              void handleExtract();
            }
          }}
          placeholder="Ví dụ: ctu, hcmut, bách khoa hcm, neu, ftu"
        />

        <button type="button" onClick={handleExtract} disabled={loading}>
          {loading ? "Đang tìm..." : "Tìm bằng Gemini"}
        </button>
      </div>

      {message && (
        <div
          className={`atlas-message ${
            message.toLowerCase().includes("lỗi") ||
            message.toLowerCase().includes("quota") ||
            message.toLowerCase().includes("không")
              ? "error"
              : ""
          }`}
        >
          {message}
        </div>
      )}

      {draft && (
        <article className="atlas-draft-card">
          <div className="atlas-draft-head">
            <div>
              <span>BẢN NHÁP AI · CHỜ XÁC MINH</span>
              <h3>{getValue(draft.universityName)}</h3>
            </div>

            <p className="atlas-draft-completeness">
              Độ đầy đủ trường dữ liệu: <strong>{Number(draft.completenessScore) || 0}/100</strong>
              <span>Chỉ phản ánh trường có/thiếu, không xác nhận tính đúng hoặc xác suất.</span>
            </p>
          </div>

          <div className="atlas-draft-review-notice" role="note">
            <strong>Bản nháp chưa được xác minh độc lập</strong>
            <p>Gemini chỉ đề xuất dữ liệu ứng viên từ kết quả tìm kiếm. Admin phải mở nguồn, đối chiếu năm, mã ngành, tổ hợp, phương thức và học phí trước khi duyệt hoặc dùng để tư vấn.</p>
          </div>

          <div className="atlas-draft-grid">
            <div>
              <span>Năm dữ liệu đề xuất</span>
              <strong>{getValue(draft.sourceYear)}</strong>
            </div>

            <div>
              <span>Số ngành</span>
              <strong>{draft.programs?.length || 0}</strong>
            </div>

            <div>
              <span>Nguồn</span>
              <strong>{draft.sourceUrl ? "Có link" : "Thiếu link"}</strong>
            </div>
          </div>

          <div className="atlas-draft-source">
            <div>
              <span>Link nguồn tuyển sinh</span>
              <strong>{draft.sourceTitle || "Chưa có tiêu đề nguồn"}</strong>
            </div>

            {draft.sourceUrl ? (
              <a href={draft.sourceUrl} target="_blank" rel="noopener noreferrer">
                Mở nguồn tuyển sinh
              </a>
            ) : (
              <span>Gemini chưa trả link nguồn</span>
            )}
          </div>

          {draft.warnings && draft.warnings.length > 0 && (
            <div className="atlas-draft-warnings">
              <strong>Cảnh báo dữ liệu</strong>
              <ul>
                {draft.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="atlas-draft-programs">
            <h4>Ngành Gemini trả về</h4>

            {draft.programs && draft.programs.length > 0 ? (
              <div className="atlas-draft-program-list">
                {draft.programs.map((program, index) => (
                  <div
                    className="atlas-draft-program"
                    key={`${program.majorName}-${index}`}
                  >
                    <strong>{getValue(program.majorName)}</strong>
                    <p>Mã ngành: {getValue(program.majorCode)}</p>
                    <p>Tổ hợp: {getArrayText(program.combinations)}</p>
                    <p>Phương thức: {getArrayText(program.methods)}</p>
                    <p>Học phí: {getValue(program.tuitionLabel)}</p>
                    <p>Học bổng: <a href="/atlas/scholarships">Tra điều kiện và nguồn tại ATLAS ↗</a></p>
                    {program.missingFields && program.missingFields.length > 0 && (
                      <p>Thiếu trường dữ liệu: {program.missingFields.join(", ")}</p>
                    )}
                    {program.notes && <p>Ghi chú: {program.notes}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="atlas-empty-line">
                Gemini chưa trả về ngành đủ rõ. Hãy thử nhập tên trường đầy đủ
                hơn.
              </p>
            )}
          </div>

          <div className="atlas-draft-actions">
            <button type="button" onClick={handleSaveToAtlas}>
              Lưu bản nháp chờ xác minh
            </button>

            {rawText && (
              <details>
                <summary>Xem JSON Gemini trả về</summary>
                <pre>{rawText}</pre>
              </details>
            )}
          </div>
        </article>
      )}
    </section>
  );
}