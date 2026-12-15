import { useEffect, useRef, useState } from "react";
import HavenScholarshipExplorer from "../../haven/HavenScholarshipExplorer";
import PublicSourceSearchPanel from "../../../components/common/PublicSourceSearchPanel";
import ModuleDraftFeedback from "../../../components/common/ModuleDraftFeedback";
import { useModuleDraft } from "../../../lib/useModuleDraft";
import {
  normalizeHavenScholarshipChecklistDraft,
  type HavenScholarshipChecklistDraft,
} from "../../../lib/havenDraftSchema";

type ScholarshipDraft = Record<string, unknown> & {
  scholarshipChecklist?: HavenScholarshipChecklistDraft;
};

/** Canonical ATLAS scholarship discovery view; checklist choices persist in the
 * owner-scoped HAVEN support draft so the same checklist is available in either workspace. */
export default function AtlasScholarshipWorkspace() {
  const {
    draft, status, error, uid, conflict, save, markEditing, acceptRemote,
  } = useModuleDraft<ScholarshipDraft>("haven");
  const [checked, setChecked] = useState<HavenScholarshipChecklistDraft>({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState<"success" | "warning" | "error">("success");
  const editVersion = useRef(0);
  const ownerUid = useRef("");

  useEffect(() => {
    setChecked(normalizeHavenScholarshipChecklistDraft(draft?.scholarshipChecklist));
    setDirty(false);
    if (ownerUid.current !== uid) {
      ownerUid.current = uid;
      editVersion.current += 1;
      setNotice("");
    }
  }, [draft, uid]);

  function updateChecklist(update: (current: HavenScholarshipChecklistDraft) => HavenScholarshipChecklistDraft) {
    markEditing();
    editVersion.current += 1;
    setDirty(true);
    setNotice("");
    setChecked(current => normalizeHavenScholarshipChecklistDraft(update(current)));
  }

  async function saveChecklist() {
    if (!uid || (status !== "ready" && status !== "empty") || saving) return;
    const revision = editVersion.current;
    setSaving(true);
    setNotice("");
    try {
      await save({
        ...(draft ?? {}),
        scholarshipChecklist: normalizeHavenScholarshipChecklistDraft(checked),
      });
      if (editVersion.current === revision) {
        setDirty(false);
        setNoticeTone("success");
        setNotice("Danh sách tự kiểm tra đã được lưu vào hồ sơ hỗ trợ trên Firestore.");
      } else {
        setNoticeTone("warning");
        setNotice("Đã lưu phiên bản trước; thay đổi mới vẫn chưa được lưu.");
      }
    } catch (cause) {
      setNoticeTone("error");
      setNotice(cause instanceof Error ? cause.message : "Không thể lưu danh sách. Hãy kiểm tra kết nối và thử lại.");
    } finally {
      setSaving(false);
    }
  }

  async function loadLatestChecklist() {
    if (!window.confirm("Tải bản mới nhất sẽ thay thế các thay đổi chưa lưu trên thiết bị này. Bạn có muốn tiếp tục?")) return;
    try {
      const remote = await acceptRemote();
      setChecked(normalizeHavenScholarshipChecklistDraft(remote?.scholarshipChecklist));
      setDirty(false);
      setNoticeTone("success");
      setNotice("Đã tải danh sách mới nhất từ Firestore.");
    } catch (cause) {
      setNoticeTone("error");
      setNotice(cause instanceof Error ? cause.message : "Không thể tải bản mới nhất.");
    }
  }

  return (
    <section className="cla-atlas-scholarship-workspace">
      <HavenScholarshipExplorer
        moduleLabel="ATLAS"
        checked={checked}
        onCheckedChange={updateChecklist}
      />
      <section className="cla-firestore-save cla-module-save-panel" aria-label="Lưu danh sách học bổng">
        <button type="button" onClick={() => void saveChecklist()}
          disabled={!uid || saving || (status !== "ready" && status !== "empty")}>
          {saving ? "Đang lưu…" : "Lưu danh sách tự kiểm tra"}
        </button>
        {conflict && <button type="button" onClick={() => void loadLatestChecklist()}>
          Tải bản mới nhất (bỏ thay đổi trên máy này)
        </button>}
        <ModuleDraftFeedback
          status={status}
          error={error}
          conflict={conflict}
          saving={saving}
          notice={notice}
          noticeTone={noticeTone}
          dirty={dirty}
        />
      </section>
      <details className="cla-focus-disclosure">
        <summary>Tìm thêm học bổng ngoài thư viện (nâng cao)</summary>
        <PublicSourceSearchPanel topic="scholarship" />
      </details>
    </section>
  );
}
