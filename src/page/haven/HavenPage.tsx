import { currentFocusedPath } from "../../lib/focusedModuleRoute";
import PublicSourceSearchPanel from "../../components/common/PublicSourceSearchPanel";
import ModuleSectionNav from "../../components/common/ModuleSectionNav";
import ModuleInputObservatory from "../../components/common/ModuleInputObservatory";
import ModuleDraftFeedback from "../../components/common/ModuleDraftFeedback";
import { useRef } from "react";
import { allValid, isBlankOrValid } from "../../lib/inputValidation";
import { useStudentTranscript } from "../seed/hooks/useStudentTranscript";
import { getLatestSubjectGrades } from "../seed/services/transcriptData";
import { canPrefillFromVerifiedTranscript } from "../../lib/transcriptPrefillEligibility";
import { useEffect } from "react";
import { useModuleDraft } from "../../lib/useModuleDraft";
import { useMemo, useState } from "react";
import appLogo from "../../assets/logo cla.webp";
import UserMenu from "../../components/common/UserMenu";
import {
  getHavenRiskLabel,
  runHavenSupport,
  type HavenRiskLevel,
} from "../../lib/havenSupportEngine";
import "../../styles.css";
import HavenPressureTopology from "./HavenPressureTopology";
import HavenBudgetScenario from "./HavenBudgetScenario";
import HavenScholarshipExplorer from "./HavenScholarshipExplorer";
import {
  DEFAULT_HAVEN_BUDGET_SCENARIO,
  isValidHavenBudgetScenarioDraft,
  normalizeHavenBudgetScenarioDraft,
  normalizeHavenScholarshipChecklistDraft,
  type HavenBudgetScenarioDraft,
  type HavenScholarshipChecklistDraft,
} from "../../lib/havenDraftSchema";

function toNumber(value: string) {
  const parsed = Number(value.replace(",", "."));

  if (!Number.isFinite(parsed)) return 0;

  return Math.max(0, parsed);
}

function getRiskClass(riskLevel: HavenRiskLevel) {
  if (riskLevel === "LOW") return "low";
  if (riskLevel === "MEDIUM") return "medium";
  return "high";
}

type HavenModuleDraft = {
  gpa: string;
  englishScore: string;
  tuitionPressure: string;
  studyPressure: string;
  admissionRisk: string;
  financialNeed: string;
  budgetScenario?: HavenBudgetScenarioDraft;
  scholarshipChecklist?: HavenScholarshipChecklistDraft;
};

export default function HavenPage() {
  const view = currentFocusedPath();
  const [gpa, setGpa] = useState("");
  const [englishScore, setEnglishScore] = useState("");
  const [tuitionPressure, setTuitionPressure] = useState("");
  const [studyPressure, setStudyPressure] = useState("");
  const [admissionRisk, setAdmissionRisk] = useState("");
  const [financialNeed, setFinancialNeed] = useState("");
  const [budgetScenario, setBudgetScenario] = useState<HavenBudgetScenarioDraft>(() => ({ ...DEFAULT_HAVEN_BUDGET_SCENARIO }));
  const [scholarshipChecklist, setScholarshipChecklist] = useState<HavenScholarshipChecklistDraft>({});

  const { draft: savedDraft, status: saveStatus, error: draftError, uid: draftOwnerUid, conflict: draftConflict, save: saveDraft, markEditing, acceptRemote } = useModuleDraft<HavenModuleDraft>("haven");
  const transcript = useStudentTranscript();
  const seededFromTranscript = useRef<string | null>(null);
  const localInputEdited = useRef(false);
  useEffect(() => {
    if (!transcript.data) return;
    const yearly = Object.values(transcript.data.yearly).filter((x): x is number => typeof x === "number" && Number.isFinite(x));
    const english = getLatestSubjectGrades(transcript.data).find(x => x.subject === "Tiếng Anh");
    const englishGrade = english?.provisional;
    if (!canPrefillFromVerifiedTranscript({
      draftOwnerUid, transcriptOwnerUid: transcript.userId,
      draftStatus: saveStatus, transcriptStatus: transcript.status,
      seededOwnerUid: seededFromTranscript.current,
      hasSupportedGrades: yearly.length > 0 || (englishGrade !== null && englishGrade !== undefined),
      hasLocalEdits: localInputEdited.current,
    })) return;
    seededFromTranscript.current = draftOwnerUid;
    if (yearly.length) setGpa(current => current || String(Math.round(yearly.reduce((a,b)=>a+b,0)/yearly.length*100)/100));
    if (englishGrade !== null && englishGrade !== undefined) {
      setEnglishScore(current => current || String(englishGrade));
    }
  }, [transcript.data, transcript.userId, transcript.status, draftOwnerUid, saveStatus]);

  const [saveNotice, setSaveNotice] = useState("");
  const [saveNoticeTone, setSaveNoticeTone] = useState<"success" | "warning" | "error">("success");
  const [saving, setSaving] = useState(false);
  const [hasLocalEdits, setHasLocalEdits] = useState(false);
  const editVersion = useRef(0);
  function markLocalEdit() {
    markEditing();
    editVersion.current += 1;
    setHasLocalEdits(true);
    // Never leave a previous successful save notice visible after new edits.
    setSaveNotice("");
  }
  // CP52: never show a previous account's draft after sign-out/account switch.
  const lastDraftOwner = useRef<string | null>(null);
  useEffect(() => {
    if (lastDraftOwner.current === null) {
      lastDraftOwner.current = draftOwnerUid;
      return;
    }
    if (lastDraftOwner.current === draftOwnerUid) return;
    lastDraftOwner.current = draftOwnerUid;
    localInputEdited.current = false;
    setGpa("");
    setEnglishScore("");
    setTuitionPressure("");
    setStudyPressure("");
    setAdmissionRisk("");
    setFinancialNeed("");
    setBudgetScenario({ ...DEFAULT_HAVEN_BUDGET_SCENARIO });
    setScholarshipChecklist({});
    setSaveNotice("");
    setHasLocalEdits(false);
    editVersion.current += 1;
  }, [draftOwnerUid]);

  useEffect(() => {
    if (!savedDraft) return;
    setGpa(savedDraft.gpa);
    setEnglishScore(savedDraft.englishScore);
    setTuitionPressure(savedDraft.tuitionPressure);
    setStudyPressure(savedDraft.studyPressure);
    setAdmissionRisk(savedDraft.admissionRisk);
    setFinancialNeed(savedDraft.financialNeed);
    setBudgetScenario(normalizeHavenBudgetScenarioDraft(savedDraft.budgetScenario));
    setScholarshipChecklist(normalizeHavenScholarshipChecklistDraft(savedDraft.scholarshipChecklist));
  }, [savedDraft]);
  async function loadLatestDraft() {
    setSaveNotice("");
    try {
      const remote = await acceptRemote();
      setGpa(remote?.gpa ?? "");
      setEnglishScore(remote?.englishScore ?? "");
      setTuitionPressure(remote?.tuitionPressure ?? "");
      setStudyPressure(remote?.studyPressure ?? "");
      setAdmissionRisk(remote?.admissionRisk ?? "");
      setFinancialNeed(remote?.financialNeed ?? "");
      setBudgetScenario(normalizeHavenBudgetScenarioDraft(remote?.budgetScenario));
      setScholarshipChecklist(normalizeHavenScholarshipChecklistDraft(remote?.scholarshipChecklist));
      localInputEdited.current = false;
      editVersion.current += 1;
      setHasLocalEdits(false);
      setSaveNoticeTone("success");
      setSaveNotice("Đã tải bản nháp mới nhất từ máy chủ.");
    } catch (error) {
      setSaveNoticeTone("error");
      setSaveNotice(error instanceof Error ? error.message : "Không thể tải bản mới nhất.");
    }
  }

  async function saveCurrentDraft() {
    setSaving(true);
    setSaveNotice("");
    const revision = editVersion.current;
    try {
      if (![gpa, englishScore].every(v => isBlankOrValid(v, 0, 10)) ||
          ![tuitionPressure, studyPressure, admissionRisk, financialNeed].every(v => isBlankOrValid(v, 0, 100)) ||
          !isValidHavenBudgetScenarioDraft(budgetScenario)) {
        throw new Error("GPA/tiếng Anh phải từ 0–10; chỉ số hỗ trợ từ 0–100; khoản ngân sách phải là số nguyên VND hợp lệ.");
      }
      await saveDraft({
        gpa, englishScore, tuitionPressure, studyPressure, admissionRisk, financialNeed,
        budgetScenario,
        scholarshipChecklist,
      });
      if (editVersion.current === revision) {
        setHasLocalEdits(false);
        setSaveNoticeTone("success");
        setSaveNotice("Đã lưu vào hồ sơ của bạn.");
      } else {
        setSaveNoticeTone("warning");
        setSaveNotice("Đã lưu phiên bản trước; thay đổi mới vẫn chưa lưu.");
      }
    } catch (error) {
      setSaveNoticeTone("error");
      setSaveNotice(error instanceof Error ? error.message : "Không thể lưu dữ liệu. Hãy kiểm tra kết nối và thử lại.");
    } finally { setSaving(false); }
  }

  const result = useMemo(() => {
    return runHavenSupport({
      gpa: toNumber(gpa),
      englishScore: toNumber(englishScore),
      tuitionPressure: toNumber(tuitionPressure),
      studyPressure: toNumber(studyPressure),
      admissionRisk: toNumber(admissionRisk),
      financialNeed: toNumber(financialNeed),
    });
  }, [
    gpa,
    englishScore,
    tuitionPressure,
    studyPressure,
    admissionRisk,
    financialNeed,
  ]);

  const hasInputs = allValid([
    [gpa, 0, 10], [englishScore, 0, 10],
    [tuitionPressure, 0, 100], [studyPressure, 0, 100],
    [admissionRisk, 0, 100], [financialNeed, 0, 100],
  ]);

  const renderDraftSavePanel = () => (
    <div className="cla-firestore-save cla-module-save-panel" aria-label="Lưu bản nháp HAVEN">
      <button type="button" disabled={saving || (saveStatus !== "ready" && saveStatus !== "empty")} onClick={() => void saveCurrentDraft()}>
        {saving ? "Đang lưu…" : "Lưu dữ liệu HAVEN"}
      </button>
      {draftConflict && <button type="button" onClick={() => void loadLatestDraft()}>Tải bản mới nhất (bỏ thay đổi trên máy này)</button>}
      <ModuleDraftFeedback status={saveStatus} error={draftError} conflict={draftConflict}
        saving={saving} notice={saveNotice} noticeTone={saveNoticeTone}
        dirty={hasLocalEdits} />
    </div>
  );

  return (
    <main className="haven-page">
      <header className="haven-floating-header">
        <a
          className="haven-home-logo"
          href="/student"
          aria-label="Về trang học sinh"
        >
          <img src={appLogo} alt="Cognitive Learn" />
        </a>

        <UserMenu />
      </header>

      <section className="haven-shell">
        {view === "/haven" && <>
          <section className="haven-hero">
          <div>
            <span>HAVEN · HÀNH TRANG THẾ GIỚI</span>
            <h1>Học bổng và hỗ trợ tài chính</h1>
            <p>
              Haven tập trung vào học bổng, ngân sách, khả năng chi trả và các phương án hỗ trợ học sinh.
              Tuyển sinh trong nước, chương trình liên kết và du học quốc tế đều được tra cứu trong Atlas.
            </p>
          </div>

          <aside>
            <span>Mức chuẩn bị (tham khảo)</span>
            <strong>{hasInputs ? `${result.supportReadinessScore}/100` : "Chưa đủ dữ liệu"}</strong>
            <em className={`haven-risk ${getRiskClass(result.riskLevel)}`}>
              {hasInputs ? getHavenRiskLabel(result.riskLevel) : "Chưa đánh giá"}
            </em>
          </aside>
        </section></>}

        <ModuleSectionNav moduleKey="haven" />
        {view === "/haven" && <ModuleInputObservatory moduleName="Haven" editHref="/haven/finance#haven-financial"
          resultHref="/haven/plan" resultLabel="Xem kế hoạch hỗ trợ" canSimulate={hasInputs}
          note="GPA và điểm tiếng Anh cần kiểm tra nguồn học bạ. Các ô áp lực là tự nhập theo giả định, không phải chẩn đoán hay xác suất nhận học bổng."
          groups={[
            { key: "academic", title: "Thông tin học tập (0–10)", fields: [
              { key: "gpa", label: "GPA", value: gpa, min: 0, max: 10 },
              { key: "english", label: "Điểm tiếng Anh", value: englishScore, min: 0, max: 10 },
            ] },
            { key: "support", title: "Đầu vào hỗ trợ (0–100)", fields: [
              { key: "tuition", label: "Áp lực học phí", value: tuitionPressure, min: 0, max: 100 },
              { key: "study", label: "Áp lực học tập", value: studyPressure, min: 0, max: 100 },
              { key: "admission", label: "Rủi ro tuyển sinh", value: admissionRisk, min: 0, max: 100 },
              { key: "financial", label: "Nhu cầu tài chính", value: financialNeed, min: 0, max: 100 },
            ] },
          ]} />}

        {view === "/haven/scholarships" && <>
          <section id="haven-scholarships" className="cla-haven-study-link">
          <strong>Học bổng và điều kiện</strong>
          <p>Haven đánh giá điều kiện học bổng và nhu cầu hỗ trợ tài chính. Mỗi học bổng cụ thể phải có nguồn cấp, thời hạn, yêu cầu chứng chỉ và năm; không tự coi chỉ số phù hợp là xác suất nhận học bổng.</p>
          <a href="/atlas/study-abroad">Mở Atlas để tra quốc gia, trường và điều kiện du học ↗</a>
          <HavenScholarshipExplorer
            checked={scholarshipChecklist}
            onCheckedChange={update => {
              markLocalEdit();
              localInputEdited.current = true;
              setScholarshipChecklist(current => normalizeHavenScholarshipChecklistDraft(update(current)));
            }}
          />
          {renderDraftSavePanel()}
          <details className="cla-focus-disclosure">
            <summary>Tìm thêm học bổng ngoài thư viện (nâng cao)</summary>
            <PublicSourceSearchPanel topic="scholarship" />
          </details>
        </section></>}

        {view === "/haven/finance" && <>
          <HavenBudgetScenario
            value={budgetScenario}
            onChange={next => {
              markLocalEdit();
              localInputEdited.current = true;
              setBudgetScenario(normalizeHavenBudgetScenarioDraft(next));
            }}
          />
          {renderDraftSavePanel()}
        </>}
{view === "/haven/finance" && <details className="cla-focus-disclosure" open={window.location.hash === "#haven-financial" ? true : undefined}><summary>Nhập và lưu chỉ số hỗ trợ cá nhân</summary>        <section id="haven-financial" className="haven-control-panel">
          <div className="haven-control-head">
            <div>
              <span>SUPPORT INPUT</span>
              <h2>Dữ liệu mô phỏng hỗ trợ</h2>
              <p>
                Khi có dữ liệu điểm đã lưu, Haven có thể đề xuất điền GPA và điểm tiếng Anh. Các chỉ số áp lực là tự nhập, chưa phải thang đo được xác thực.
              </p>
            </div>
          </div>

          <div className="haven-form-grid">
            <label>
              <span>GPA</span>
              <input value={gpa} onChange={(event) => { markLocalEdit(); localInputEdited.current = true; setGpa(event.target.value); }} />
            </label>

            <label>
              <span>Điểm tiếng Anh</span>
              <input
                value={englishScore}
                onChange={(event) => { markLocalEdit(); localInputEdited.current = true; setEnglishScore(event.target.value); }}
              />
            </label>

            <label>
              <span>Áp lực học phí</span>
              <input
                value={tuitionPressure}
                onChange={(event) => { markLocalEdit(); localInputEdited.current = true; setTuitionPressure(event.target.value); }}
              />
            </label>

            <label>
              <span>Áp lực học tập</span>
              <input
                value={studyPressure}
                onChange={(event) => { markLocalEdit(); localInputEdited.current = true; setStudyPressure(event.target.value); }}
              />
            </label>

            <label>
              <span>Rủi ro tuyển sinh</span>
              <input
                value={admissionRisk}
                onChange={(event) => { markLocalEdit(); localInputEdited.current = true; setAdmissionRisk(event.target.value); }}
              />
            </label>

            <label>
              <span>Nhu cầu tài chính</span>
              <input
                value={financialNeed}
                onChange={(event) => { markLocalEdit(); localInputEdited.current = true; setFinancialNeed(event.target.value); }}
              />
            </label>
          </div>
        </section></details>}

        {view === "/haven/finance" && hasInputs && <HavenPressureTopology values={{
          tuitionPressure: toNumber(tuitionPressure),
          studyPressure: toNumber(studyPressure),
          admissionRisk: toNumber(admissionRisk),
          financialNeed: toNumber(financialNeed),
        }} result={result} />}

        {["/haven/plan", "/haven/scholarships", "/haven/finance"].includes(view) && (hasInputs ? (<>
        {view === "/haven/plan" && <>
          <section id="haven-support-roles" className="haven-summary-grid">
          <article>
            <span>KẾ HOẠCH CỦA BẠN</span>
            <h2>Gợi ý tài chính và học tập</h2>
            <p>{result.studentSummary}</p>
          </article>

          <article>
            <span>ÁP LỰC TỔNG HỢP</span>
            <h2>{result.familyPressureScore}/100</h2>
            <p>
              Chỉ số này phản ánh mức áp lực tổng hợp từ học phí, học tập, tuyển
              sinh và nhu cầu tài chính.
            </p>
          </article>
        </section></>}

        {view === "/haven/plan" && <>
          <section id="haven-support-plan" className="haven-section">
          <div className="haven-section-head">
            <div>
              <span>SUPPORT PLAN</span>
              <h2>Việc bạn nên làm tiếp theo</h2>
            </div>
          </div>

          <div className="haven-support-list">
            {result.supportItems.map((item) => (
              <article className="haven-support-card" key={item.id}>
                <em>{item.priority}</em>
                <span>{item.type}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section></>}

        {view === "/haven/scholarships" && <>
          <section id="haven-scholarship-scenarios" className="haven-section">
          <div className="haven-section-head">
            <div>
              <span>SUPPORT POLICY ARCHETYPES</span>
              <h2>Nhóm chính sách hỗ trợ nên đối chiếu</h2>
            </div>
          </div>
          <p className="haven-scholarship-note">Các mục dưới đây là nhóm chính sách minh họa do quy tắc Haven phân loại, không phải danh mục học bổng cụ thể đã xác minh. Chỉ được coi là cơ hội có thể nộp khi có URL chính thức, đơn vị cấp, năm tuyển, tiêu chí, chứng chỉ, hạn nộp và ngày kiểm tra.</p>

          <div className="haven-scholarship-grid">
            {result.scholarshipOptions.map((option) => (
              <article className="haven-scholarship-card" key={option.title}>
                <div>
                  <span>{option.fitScore}/100 · mức phù hợp theo quy tắc</span>
                  <h3>{option.title}</h3>
                  <p>{option.reason}</p>
                </div>

                <ul>
                  {option.requirements.map((requirement) => (
                    <li key={requirement}>{requirement}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section></>}

        {result.warnings.length > 0 && (
          <section className="haven-warning">
            <strong>Cảnh báo từ Haven</strong>
            <ul>
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </section>
        )}
        </>) : <section className="cla-transcript-hint" role="status"> <span id="haven-support-roles" />Chưa đủ dữ liệu để tính chỉ số hỗ trợ cá nhân và gợi ý theo quy tắc. Tra cứu học bổng và mô phỏng tiền hoạt động độc lập. <a href="/haven/finance#haven-financial">Mở phần chỉ số hỗ trợ cá nhân</a>.</section>)}
      </section>
    </main>
  );
}