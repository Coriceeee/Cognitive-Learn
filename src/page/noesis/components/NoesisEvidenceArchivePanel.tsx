import { useCallback, useEffect, useState } from "react";
import type { CognitiveResult } from "../../../engines/cognitive/cognitiveEngine.ts";
import { buildNoesisEvidenceRecord } from "../../../lib/noesisEvidenceRecord.ts";
import {
  buildNoesisImmutableEvidenceBundle,
  type NoesisArchiveDataScope,
} from "../../../lib/noesisEvidenceArchive.ts";
import { CLA_BUILD_COMMIT_HASH } from "../../../lib/buildProvenance.ts";
import {
  eraseNoesisImmutableEvidence,
  listNoesisImmutableEvidence,
  NOESIS_EVIDENCE_ARCHIVE_ENABLED,
  saveNoesisImmutableEvidence,
  type NoesisArchiveEntry,
} from "../../../lib/noesisEvidenceArchiveRepository.ts";

type Props = {
  cognitive: CognitiveResult;
  uid: string | null;
  dataScope: NoesisArchiveDataScope | null;
};

function explainError(error: unknown): string {
  const code = error instanceof Error ? error.message : "UNKNOWN";
  const messages: Record<string, string> = {
    NOESIS_ARCHIVE_RELEASE_GATE_CLOSED: "Cổng phát hành lưu trữ vẫn đang khóa.",
    NOESIS_ARCHIVE_PRODUCT_CONSENT_REQUIRED: "Cần có đồng ý sử dụng sản phẩm còn hiệu lực trước khi lưu.",
    NOESIS_ARCHIVE_OWNER_MISMATCH: "Phiên đăng nhập không khớp hồ sơ đang xem.",
    NOESIS_ARCHIVE_INTEGRITY_FAILED: "Không thể xác minh tính toàn vẹn; bản ghi chưa được xóa.",
    permission_denied: "Firestore từ chối thao tác. Cần đối chiếu Rules đang triển khai.",
  };
  return messages[code] ?? "Không thể hoàn tất thao tác. Hãy kiểm tra quyền và trạng thái đồng bộ.";
}

export default function NoesisEvidenceArchivePanel({ cognitive, uid, dataScope }: Props) {
  const [entries, setEntries] = useState<NoesisArchiveEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    if (!NOESIS_EVIDENCE_ARCHIVE_ENABLED || !uid || !dataScope) {
      setEntries([]);
      return;
    }
    setLoading(true);
    try {
      setEntries(await listNoesisImmutableEvidence(uid, dataScope));
    } catch (error) {
      setNotice(explainError(error));
    } finally {
      setLoading(false);
    }
  }, [uid, dataScope]);

  useEffect(() => {
    let active = true;
    if (!NOESIS_EVIDENCE_ARCHIVE_ENABLED || !uid || !dataScope) {
      setEntries([]);
      return () => { active = false; };
    }
    setLoading(true);
    void listNoesisImmutableEvidence(uid, dataScope).then(value => {
      if (active) setEntries(value);
    }).catch(error => {
      if (active) setNotice(explainError(error));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [uid, dataScope]);

  const saveCurrent = async () => {
    if (!uid || !dataScope || busy) return;
    setBusy(true);
    setNotice("");
    try {
      const view = buildNoesisEvidenceRecord(cognitive);
      const bundle = await buildNoesisImmutableEvidenceBundle(view, {
        dataScope,
        codeCommitHash: CLA_BUILD_COMMIT_HASH,
      });
      const result = await saveNoesisImmutableEvidence(uid, dataScope, bundle);
      if (result.status === "VERIFIED") {
        setNotice("Đã lưu và đọc lại thành công. Hash của snapshot và kết quả đã khớp.");
        await reload();
      } else {
        setNotice("Firestore đã xác nhận ghi, nhưng chưa đọc lại được để xác minh. Không nhấn lưu lại ngay; mã hồ sơ: " + result.recordId);
      }
    } catch (error) {
      setNotice(explainError(error));
    } finally {
      setBusy(false);
    }
  };

  const erase = async (entry: NoesisArchiveEntry) => {
    if (!uid || busy || !window.confirm("Xóa hồ sơ minh chứng này cùng snapshot đầu vào? Một biên nhận xóa tối thiểu sẽ được giữ lại.")) return;
    setBusy(true);
    setNotice("");
    try {
      const result = await eraseNoesisImmutableEvidence(uid, entry.record.recordId);
      setNotice(result.status === "ERASED_AND_VERIFIED"
        ? "Đã xác minh hồ sơ và snapshot được xóa khỏi Firestore. Biên nhận xóa: " + result.receiptId
        : "Yêu cầu xóa đã được Firestore xác nhận nhưng chưa đọc lại để xác minh. Biên nhận: " + result.receiptId);
      await reload();
    } catch (error) {
      setNotice(explainError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="noesis-evidence-archive" aria-labelledby="noesis-evidence-archive-title">
      <header>
        <div>
          <span className="lumen-eyebrow">CP140 · IMMUTABLE EVIDENCE ARCHIVE</span>
          <h3 id="noesis-evidence-archive-title">Kho hồ sơ minh chứng</h3>
          <p>Lưu riêng snapshot đầu vào và kết quả NOESIS, liên kết bằng ID và SHA-256. Kho này chỉ phục vụ giải thích sản phẩm; không phải kho dữ liệu nghiên cứu.</p>
        </div>
        <span className="noesis-evidence-archive-status">{NOESIS_EVIDENCE_ARCHIVE_ENABLED ? "Đã mở cổng" : "Chưa kích hoạt"}</span>
      </header>

      <div className="noesis-evidence-archive-governance" role="note">
        <strong>Research consent: chưa được cấp</strong>
        <p>Mọi hồ sơ được đóng dấu <code>researchConsent=false</code> và <code>researchUse=NOT_AUTHORIZED</code>. Không được đưa vào cohort, huấn luyện mô hình hoặc báo cáo nghiên cứu. Hash chứng minh tính nhất quán nội dung, không chứng minh dữ liệu tự khai báo là đúng.</p>
      </div>

      {!NOESIS_EVIDENCE_ARCHIVE_ENABLED ? (
        <div className="noesis-evidence-archive-locked">
          <strong>Lưu trữ đang bị khóa an toàn</strong>
          <p>Chưa xác nhận Rules đang áp dụng cho Firebase production, chưa hoàn tất kiểm thử Emulator trên bộ Rules CP140 và chưa có thời hạn lưu trữ được phê duyệt. Việc đặt biến môi trường không thể tự mở khóa chức năng này.</p>
          <small>Không có truy vấn đọc, ghi hoặc xóa nào được thực hiện từ khu vực này.</small>
        </div>
      ) : (
        <>
          <div className="noesis-evidence-archive-toolbar">
            <span>{dataScope === "demo" ? "Phạm vi DEMO · không dùng làm bằng chứng nghiên cứu" : dataScope === "student" ? "Phạm vi hồ sơ cá nhân" : "Chưa có hồ sơ được xác minh"}</span>
            <button type="button" onClick={saveCurrent} disabled={!uid || !dataScope || busy}>
              {busy ? "Đang xử lý…" : "Lưu kết quả hiện tại"}
            </button>
          </div>
          {loading ? <p className="noesis-evidence-archive-empty">Đang đọc hồ sơ từ máy chủ…</p> : entries.length === 0 ? (
            <p className="noesis-evidence-archive-empty">Chưa có hồ sơ minh chứng được lưu.</p>
          ) : (
            <div className="noesis-evidence-archive-list">
              {entries.map(entry => (
                <article key={entry.record.recordId}>
                  <div>
                    <strong>{entry.record.output.value === null ? "Chưa đủ dữ liệu" : entry.record.output.value + "/100"}</strong>
                    <small>{entry.createdAt ?? "Không có server timestamp"}</small>
                  </div>
                  <p>Record: <code>{entry.record.recordId}</code></p>
                  <p>SHA-256: <code>{entry.record.recordHash.slice(0, 20)}…</code></p>
                  <span className={entry.integrity.valid ? "is-verified" : "is-invalid"}>
                    {entry.integrity.valid ? "Đã kiểm tra hash và liên kết snapshot" : "Không xác minh được: " + entry.integrity.failures.join(", ")}
                  </span>
                  <button type="button" onClick={() => void erase(entry)} disabled={busy || !entry.integrity.valid}>
                    Yêu cầu xóa hồ sơ
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}
      {notice && <p className="noesis-evidence-archive-notice" role="status">{notice}</p>}
      <p className="noesis-evidence-archive-footnote">Xóa có biên nhận chỉ xác minh trạng thái trong Firestore tại thời điểm đọc lại; không chứng minh bản sao ngoài hệ thống hoặc backup đã bị xóa.</p>
    </section>
  );
}
