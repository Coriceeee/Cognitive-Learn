import { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { EMPTY_GUIDE_STATE, watchStudentGuideState, saveStudentGuideState } from "../../lib/studentPreferencesRepository";

type ModuleId = "origo" | "noesis" | "atlas" | "pronoia" | "evidentia" | "praxis" | "haven";
type GuideId = "welcome" | ModuleId;
type GuideState = {
  version: 1;
  permanentlyDisabled: boolean;
  welcomeSeen: boolean;
  visitedModules: ModuleId[];
  seenModuleGuides: ModuleId[];
  autoCompleted: boolean;
};

const MODULES: Record<ModuleId, { brand: string; title: string; purpose: string; href: string; action: string; steps: string[] }> = {
  origo: {
    brand: "ORIGO",
    title: "Hồ sơ học tập",
    purpose: "Đây là nơi bạn cung cấp thông tin học tập để các phần khác có căn cứ hỗ trợ.",
    href: "/origo/profile",
    action: "Mở hồ sơ học tập",
    steps: [
      "Kiểm tra thông tin cá nhân, mục tiêu và các môn học đã chọn. Bạn chưa cần chốt ngành hoặc trường ngay.",
      "Nhập điểm học bạ theo những học kỳ bạn đang có. Học kỳ chưa có điểm cứ để trống; không nhập 0 thay cho dữ liệu thiếu.",
      "Lưu hồ sơ và kiểm tra trạng thái đồng bộ. NOESIS và ATLAS sẽ sử dụng dữ liệu phù hợp từ hồ sơ này."
    ]
  },
  noesis: {
    brand: "NOESIS",
    title: "Phân tích năng lực",
    purpose: "NOESIS giải thích dữ liệu học tập và các chỉ báo thử nghiệm; không phải bài kiểm tra IQ hay chẩn đoán tâm lý.",
    href: "/noesis",
    action: "Mở phân tích NOESIS",
    steps: [
      "Trước hết xem dữ liệu nào được lấy từ ORIGO. Điểm học bạ và các thông tin tự đánh giá là những loại dữ liệu khác nhau.",
      "Mở từng chỉ báo để xem nguồn, cách tính, ý nghĩa và giới hạn. Một số chỉ báo cần hai lần ghi nhận mới tính được.",
      "Đọc gợi ý như thông tin tham khảo, sau đó tự chọn bước tiếp theo. Chỉ số cao không phải lúc nào cũng tốt và 7/7 không có nghĩa chính xác 100%."
    ]
  },
  atlas: {
    brand: "ATLAS",
    title: "Khám phá ngành và trường",
    purpose: "ATLAS giúp bạn khám phá ngành nghề, trường và thông tin tuyển sinh trong nước hoặc quốc tế theo nguồn dữ liệu hiện có.",
    href: "/atlas/recommendations",
    action: "Khám phá ngành và trường",
    steps: [
      "Nếu chưa biết chọn ngành, bắt đầu từ sở thích, môn học bạn quan tâm và điều kiện mong muốn. Không bắt buộc phải có mục tiêu sẵn.",
      "Mở từng ngành hoặc trường để xem yêu cầu, tổ hợp, phương thức và nguồn tuyển sinh tương ứng.",
      "So sánh các lựa chọn và lưu phương án bạn muốn xem xét. Gợi ý không phải cam kết trúng tuyển; hãy kiểm tra nguồn chính thức."
    ]
  },
  pronoia: {
    brand: "PRONOIA",
    title: "Mô phỏng và lựa chọn",
    purpose: "PRONOIA giúp bạn so sánh các phương án học tập trước khi tự chọn một hướng đi.",
    href: "/pronoia",
    action: "Mở PRONOIA",
    steps: [
      "Chọn mục tiêu, thời gian còn lại và những điều kiện thực tế như giờ học hoặc mức chi phí.",
      "Thay đổi từng giả định để xem các phương án khác nhau. Kết quả mô phỏng phụ thuộc dữ liệu và giả định đầu vào.",
      "Đọc điểm mạnh, đánh đổi và giới hạn của từng phương án. Bạn là người quyết định có chọn và lưu chiến lược hay không."
    ]
  },
  evidentia: {
    brand: "EVIDENTIA",
    title: "Bằng chứng và quyết định",
    purpose: "EVIDENTIA lưu lại căn cứ và lịch sử để bạn hiểu vì sao một lựa chọn được đưa ra.",
    href: "/evidentia",
    action: "Mở hộ chiếu quyết định",
    steps: [
      "Chọn chu kỳ hoặc quyết định muốn xem lại.",
      "Kiểm tra dữ liệu đầu vào, nguồn, giả định và phiên bản được dùng tại thời điểm đó.",
      "Đối chiếu quyết định với hành động và kết quả đã ghi nhận. Một bản ghi chỉ phản ánh bằng chứng đang có, không chứng minh quan hệ nhân quả."
    ]
  },
  praxis: {
    brand: "PRAXIS",
    title: "Hành động và tiến bộ",
    purpose: "PRAXIS biến lựa chọn thành việc làm cụ thể, sau đó ghi nhận tiến độ để điều chỉnh.",
    href: "/praxis",
    action: "Mở kế hoạch PRAXIS",
    steps: [
      "Xem kế hoạch và chọn những việc bạn thực sự có thể thực hiện trong tuần.",
      "Ghi nhận check-in: việc đã làm, việc chưa làm và nguyên nhân. Không cần báo cáo hoàn hảo.",
      "Sau một chu kỳ, xem lại kết quả và điều chỉnh kế hoạch. Dữ liệu thực tế sẽ giúp lần phân tích sau có thêm căn cứ."
    ]
  },
  haven: {
    brand: "HAVEN",
    title: "Học bổng và hỗ trợ tài chính",
    purpose: "HAVEN giúp bạn nhìn rõ ngân sách, khả năng chi trả và phương án hỗ trợ. Thông tin học bổng, trường và điều kiện tuyển sinh cần được đối chiếu theo nguồn tương ứng.",
    href: "/haven",
    action: "Mở hỗ trợ tài chính",
    steps: [
      "Kiểm tra thông tin học tập được lấy từ hồ sơ; các khoản áp lực học phí, sinh hoạt và nhu cầu hỗ trợ là dữ liệu bạn tự nhập.",
      "Thử điều chỉnh ngân sách và chi phí để so sánh các kịch bản. Kết quả phụ thuộc giả định đầu vào, không phải kết luận tài chính.",
      "Xem kế hoạch hỗ trợ. Khi cần tìm trường, ngành, điều kiện tuyển sinh hoặc du học, chuyển sang ATLAS và kiểm tra nguồn chính thức."
    ]
  }
};

const ALL_MODULES = Object.keys(MODULES) as ModuleId[];
const EMPTY_STATE: GuideState = EMPTY_GUIDE_STATE;

function moduleForPath(path: string): ModuleId | null {
  if (/^\/(origo|student\/(profile|transcript|storage))(\/|$)/.test(path)) return "origo";
  if (/^\/(noesis|lumen)(\/|$)/.test(path)) return "noesis";
  if (/^\/(atlas|study-abroad)(\/|$)/.test(path)) return "atlas";
  if (/^\/haven(\/|$)/.test(path)) return "haven";
  if (/^\/(pronoia|orion)(\/|$)/.test(path)) return "pronoia";
  if (/^\/evidentia(\/|$)/.test(path)) return "evidentia";
  if (/^\/(praxis|pulse)(\/|$)/.test(path)) return "praxis";
  return null;
}

function isStudentJourneyPath(path: string): boolean {
  if (/^\/student\/(guide|modules|consent)(\/|$)/.test(path)) return false;
  return /^\/(student|origo|noesis|lumen|atlas|study-abroad|pronoia|orion|evidentia|praxis|pulse|haven)(\/|$)/.test(path);
}

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function friendlyGuideError(value: unknown): string {
  const candidate = value && typeof value === "object" ? value as { code?: unknown; message?: unknown } : {};
  const code = typeof candidate.code === "string" ? candidate.code : "";
  const message = typeof value === "string" ? value : typeof candidate.message === "string" ? candidate.message : "";
  if (code === "permission-denied" || /missing or insufficient permissions/i.test(message)) {
    return "Tài khoản hiện chưa có quyền lưu tiến độ hướng dẫn. Bạn vẫn có thể bỏ qua hướng dẫn và sử dụng CLA bình thường.";
  }
  if (code === "unavailable" || /network|offline|unavailable/i.test(message)) {
    return "Không thể kết nối để lưu tiến độ hướng dẫn. Hãy kiểm tra mạng hoặc tiếp tục mà không lưu tiến độ.";
  }
  return "Không thể lưu tiến độ hướng dẫn. Bạn vẫn có thể tiếp tục sử dụng CLA.";
}

export default function StudentGuidedTour({ path }: { path: string }) {
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [state, setState] = useState<GuideState>(EMPTY_STATE);
  const [active, setActive] = useState<GuideId | null>(null);
  const [step, setStep] = useState(0);
  const [deferred, setDeferred] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [hideFutureGuide, setHideFutureGuide] = useState(false);
  const [storageStatus,setStorageStatus]=useState<"loading"|"ready"|"error">("loading");
  const [storageError,setStorageError]=useState("");
  const revisionRef=useRef(0);
  const saveQueue=useRef(Promise.resolve());
  const authEpoch=useRef(0);
  const dialogRef = useRef<HTMLElement | null>(null);
  const currentModule = useMemo(() => moduleForPath(path), [path]);

  useEffect(() => onAuthStateChanged(auth,user=>setUid(user?.uid??null)),[]);

  useEffect(()=>{
    setActive(null);setDeferred(false);setManualOpen(false);setHideFutureGuide(false);
    setState(EMPTY_STATE);setLoadedUid(null);setStorageError("");revisionRef.current=0;
    const epoch=++authEpoch.current;
    if(!uid){setStorageStatus("loading");return;}
    setStorageStatus("loading");
    const stop=watchStudentGuideState(uid,result=>{
      if(epoch!==authEpoch.current||auth.currentUser?.uid!==uid)return;
      if(result.status==="syncing"){setStorageStatus("loading");return;}
      if(result.status==="error"){setStorageStatus("error");setStorageError(friendlyGuideError(result.message));return;}
      revisionRef.current=result.revision;setState(result.guide);setLoadedUid(uid);
      setStorageError("");setStorageStatus("ready");
    });
    return ()=>{authEpoch.current++;stop();};
  },[uid]);

  async function persist(next:GuideState):Promise<boolean>{
    const owner=uid,epoch=authEpoch.current;
    if(!owner||loadedUid!==owner||storageStatus!=="ready"){
      setStorageError("Chưa xác nhận được Firestore. Tiến độ hướng dẫn chưa được lưu.");return false;
    }
    const task=saveQueue.current.then(async()=>{
      if(epoch!==authEpoch.current||auth.currentUser?.uid!==owner)throw new Error("Phiên tài khoản đã thay đổi; hủy lưu tiến độ.");
      const revision=await saveStudentGuideState(owner,next,revisionRef.current);
      if(epoch!==authEpoch.current||auth.currentUser?.uid!==owner)return false;
      revisionRef.current=revision;setState(next);setStorageError("");return true;
    }).catch(error=>{
      if(epoch===authEpoch.current&&auth.currentUser?.uid===owner)
        setStorageError(friendlyGuideError(error));
      return false;
    });
    saveQueue.current=task.then(()=>undefined,()=>undefined);
    return task;
  }

  // Record that the learner has entered a module, but only after the Firestore
  // preference document is server-confirmed. Browser state is not a save.
  useEffect(() => {
    if (!uid || loadedUid !== uid || storageStatus !== "ready" || !currentModule ||
        state.visitedModules.includes(currentModule)) return;
    const visitedModules = [...state.visitedModules, currentModule];
    const allDone = ALL_MODULES.every(module => visitedModules.includes(module) && state.seenModuleGuides.includes(module));
    void persist({ ...state, visitedModules, autoCompleted: state.autoCompleted || allDone });
  }, [uid, loadedUid, storageStatus, currentModule, state]);

  useEffect(() => {
    if (!uid || loadedUid !== uid || storageStatus !== "ready" || deferred || manualOpen) return;
    if (!isStudentJourneyPath(path)) { setActive(null); return; }
    if (state.permanentlyDisabled || state.autoCompleted) { setActive(null); return; }
    if (!state.welcomeSeen) { setActive("welcome"); setStep(0); return; }
    if (currentModule && !state.seenModuleGuides.includes(currentModule)) {
      setActive(currentModule); setStep(0); return;
    }
    setActive(null);
  }, [uid, loadedUid, storageStatus, path, currentModule, state, deferred, manualOpen]);

  useEffect(() => {
    const handleManualOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ module?: ModuleId }>).detail;
      if (!detail?.module || !ALL_MODULES.includes(detail.module)) return;
      if (!uid || loadedUid !== uid || storageStatus !== "ready" || auth.currentUser?.uid !== uid) return;
      setActive(detail.module);
      setStep(0);
      setDeferred(false);
      setManualOpen(true);
    };
    window.addEventListener("cla:open-module-guide", handleManualOpen);
    return () => window.removeEventListener("cla:open-module-guide", handleManualOpen);
  }, [uid, loadedUid, storageStatus]);

  useEffect(() => {
    if (!active) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDeferred(true);
        setManualOpen(false);
        setActive(null);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []
      );
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [active]);

  if (!uid) return null;
  if (storageStatus==="error") return (
    <div role="alert" className="cla-guided-tour-storage-error">
      <p>{storageError || "Không thể tải tiến độ hướng dẫn."}</p>
      <button type="button" onClick={() => { setDeferred(true); setManualOpen(false); setActive(null); setLoadedUid(uid); setStorageStatus("ready"); }}>
        Bỏ qua hướng dẫn, đến nội dung
      </button>
    </div>
  );
  if (storageStatus==="loading" || loadedUid!==uid) return null;
  if (!active) return null;

  const defer = () => {
    setDeferred(true);
    setManualOpen(false);
    setActive(null);
  };

  const disableForever = async () => {
    if(!await persist({ ...state, permanentlyDisabled:true }))return;
    setManualOpen(false);setActive(null);
  };

  const skipWelcome = () => {
    setDeferred(true);
    setManualOpen(false);
    setActive(null);
  };

  const finishWelcome = async (destination?:string) => {
    const saved = await persist({ ...state,welcomeSeen:true, permanentlyDisabled: state.permanentlyDisabled || hideFutureGuide });
    if(!saved){
      skipWelcome();
      if(destination)window.location.href=destination;
      return;
    }
    setManualOpen(false);setActive(null);
    if(destination)window.location.href=destination;
  };

  const finishModule = async () => {
    if(active==="welcome")return finishWelcome();
    const module=active as ModuleId;
    const seenModuleGuides=[...new Set([...state.seenModuleGuides,module])];
    const allDone = ALL_MODULES.every(item => state.visitedModules.includes(item) && seenModuleGuides.includes(item));
    if(!await persist({...state,seenModuleGuides,autoCompleted:state.autoCompleted||allDone}))return;
    setManualOpen(false);setActive(null);
  };

  const module = active === "welcome" ? null : MODULES[active];
  const steps = module?.steps ?? [
    "Cognitive Learn AI giúp bạn phân tích học lực, khám phá ngành nghề, đối chiếu phương thức tuyển sinh và xây dựng kế hoạch hướng tới nguyện vọng.",
    "Bạn không cần biết tên các phân hệ. Hãy bắt đầu từ việc bạn muốn giải quyết: tạo hồ sơ, tìm ngành, kiểm tra tuyển sinh hoặc tìm hiểu du học.",
    "Thông tin và gợi ý luôn cần được đọc cùng nguồn dữ liệu và giới hạn. Bạn là người quyết định; CLA chỉ hỗ trợ bạn có thêm căn cứ."
  ];
  const stepCount = steps.length;
  const isLast = step >= stepCount - 1;

  return (
    <div className="cla-guided-tour-backdrop" role="presentation">
      <section ref={dialogRef} className="cla-guided-tour" role="dialog" aria-modal="true"
        aria-labelledby="cla-guided-tour-title" aria-describedby="cla-guided-tour-description">
        <div className="cla-guided-tour-top">
          <div className="cla-guided-tour-brand"><span className="cla-guided-tour-mark">CLA</span><span>HƯỚNG DẪN LẦN ĐẦU</span></div>
          <button type="button" className="cla-guided-tour-close" onClick={defer} aria-label="Để sau">×</button>
        </div>

        {active === "welcome" ? (
          <>
            <span className="cla-guided-tour-eyebrow">CHÀO MỪNG BẠN ĐẾN VỚI COGNITIVE LEARN AI</span>
            <h2 id="cla-guided-tour-title">Tìm ngành phù hợp, chọn trường có căn cứ.</h2>
            <p id="cla-guided-tour-description">Cognitive Learn AI (CLA) là hệ thống hỗ trợ học sinh THPT hiểu kết quả học tập, khám phá hoạt động mình yêu thích, tìm ngành và kiểm tra thông tin tuyển sinh. CLA giúp bạn xây dựng kế hoạch có căn cứ; mọi gợi ý chỉ mang tính tham khảo, bạn là người quyết định.</p>
            <div className="cla-guided-tour-welcome-steps">
              <article><b>01</b><strong>Phân tích học lực</strong><span>Học bạ và mục tiêu của bạn</span></article>
              <article><b>02</b><strong>Chọn ngành, trường</strong><span>Trong nước và du học theo nguồn hiện có</span></article>
              <article><b>03</b><strong>Lập chiến lược</strong><span>Mô phỏng, hành động và theo dõi</span></article>
            </div>
            <div className="cla-guided-tour-actions cla-guided-tour-actions--welcome">
              <a className="is-primary" href="/origo/profile?guided=1" onClick={event => { event.preventDefault(); void finishWelcome("/origo/profile?guided=1"); }}>Bắt đầu bằng hồ sơ học tập <span aria-hidden="true">↗</span></a>
              <a href="/atlas/recommendations" onClick={event => { event.preventDefault(); void finishWelcome("/atlas/recommendations"); }}>Khám phá ngành nghề trước <span aria-hidden="true">↗</span></a>
              <a href="/atlas/study-abroad" onClick={event => { event.preventDefault(); void finishWelcome("/atlas/study-abroad"); }}>Tìm hiểu du học quốc tế <span aria-hidden="true">↗</span></a>
              <button type="button" className="cla-guided-tour-skip" onClick={skipWelcome}>Bỏ qua hướng dẫn, đến nội dung</button>
            </div>
          </>
        ) : module ? (
          <>
            <span className="cla-guided-tour-eyebrow">{module.brand} · HƯỚNG DẪN PHÂN HỆ</span>
            <h2 id="cla-guided-tour-title">{module.title}</h2>
            <p id="cla-guided-tour-description">{module.purpose}</p>
            <div className="cla-guided-tour-progress"><span style={{ width: `${((step + 1) / stepCount) * 100}%` }} /></div>
            <div className="cla-guided-tour-step-count">BƯỚC {step + 1} / {stepCount}</div>
            <article className="cla-guided-tour-step-card">
              <span>{String(step + 1).padStart(2, "0")}</span>
              <p>{steps[step]}</p>
            </article>
            <div className="cla-guided-tour-actions">
              {isLast && <a className="is-primary" href={module.href} onClick={() => void finishModule()}>{module.action} <span aria-hidden="true">↗</span></a>}
              <div className="cla-guided-tour-step-actions">
                <button type="button" disabled={step === 0} onClick={() => setStep(value => Math.max(0, value - 1))}>Quay lại</button>
                {isLast
                  ? <button type="button" className="is-next" onClick={finishModule}>Đã hiểu, tiếp tục</button>
                  : <button type="button" className="is-next" onClick={() => setStep(value => Math.min(stepCount - 1, value + 1))}>Tiếp theo</button>}
              </div>
            </div>
          </>
        ) : null}

        {storageError && <p className="cla-guided-tour-error" role="alert">{storageError}</p>}

        <div className="cla-guided-tour-footer">
          <label className="cla-guide-preference"><input type="checkbox" checked={hideFutureGuide} onChange={event=>setHideFutureGuide(event.target.checked)}/> Không tự mở hướng dẫn lần sau</label>
          {hideFutureGuide && <button type="button" onClick={() => void disableForever()}>Lưu lựa chọn và đóng hướng dẫn</button>}
          <span>Lựa chọn chỉ được lưu theo tài khoản khi Firestore xác nhận. Bạn vẫn có thể mở lại bằng nút “Hướng dẫn”.</span>
        </div>
      </section>
    </div>
  );
}
