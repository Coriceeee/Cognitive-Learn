import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, getIdToken } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { watchAdvisorConversation, createAdvisorTurn, completeAdvisorTurn, failAdvisorTurn, clearAdvisorConversation } from "../../lib/advisorConversationRepository";
import { getClaApiBaseUrl } from "../../lib/claApiBase";
import claChatMascot from "../../assets/cla-chat-mascot.webp";
import { ADVISOR_PAGE_CONTEXTS, advisorPageContextFromPath, advisorSuggestionsFor, normaliseAdvisorHistory, prepareAdvisorMessage, routeAdvisorQuestion, safeAdvisorDestination, type AdvisorTurn, type AdvisorRoute } from "../../lib/advisorChatPolicy";

import { advisorLocalIntent, answerLocalDecision, isPersonalCareerAdviceQuestion, answerPersonalCareerAdvice, isPersonalLearningAdviceQuestion, isFocusLearningAdviceRequest, additionalDailyStudyHours, answerPersonalLearningAdvice, remoteAdvisorTurns, type AdvisorLocalIntent, type AdvisorLocalAnswer } from "../../lib/advisorDecisionContext";
import { useOptionalVerifiedStudentProfile } from "../../page/seed/hooks/StudentProfileContext";
import { safeAdmissionAdvisorSource } from "../../lib/advisorAdmissionAnswers";
import { loadCareerExplorationProfile } from "../../lib/careerExplorationRepository";
import { answerClaKnowledge } from "../../lib/claKnowledgeRetrieval";
import { answerVerifiedCutoff, safeCutoffSource } from "../../lib/atlasDecisionComparison";

type AdvisorDisplayTurn = AdvisorTurn & { source?: string; destination?: AdvisorRoute["destination"] | AdvisorLocalAnswer["destination"]; linkLabel?: string; remote?: boolean; privateIntent?: string };

function advisorFailureMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "code" in error && error.code === "permission-denied") {
    return "Firestore đang từ chối quyền lưu lịch sử CLA. Câu hỏi vẫn được giữ trong ô nhập và chưa được gửi lên Gemini. Cần kiểm tra trạng thái tài khoản học sinh và xác nhận quyền sử dụng sản phẩm.";
  }
  return error instanceof Error ? error.message : fallback;
}
export default function FloatingAdvisorChat() {
  const currentPath = window.location.pathname;
  const pageContext = advisorPageContextFromPath(currentPath);
  const pageContextLabel = ADVISOR_PAGE_CONTEXTS[pageContext];
  const suggestions = advisorSuggestionsFor(pageContext);
  const studentContext = useOptionalVerifiedStudentProfile();
  const [open, setOpen] = useState(false);
  const [sessionUid, setSessionUid] = useState<string|null>(null);
  const authenticated = Boolean(sessionUid && auth.currentUser?.uid === sessionUid);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<AdvisorDisplayTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [historyStatus,setHistoryStatus]=useState<"loading"|"ready"|"error">("loading");
  const [historyError,setHistoryError]=useState("");
  const scrollAnchor = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  useEffect(() => onAuthStateChanged(auth, user => {
    controllerRef.current?.abort(); controllerRef.current = null;
    setSessionUid(user?.uid ?? null); setQuestion(""); setLoading(false);
    setTurns([]); setNotice("");
  }), []);
  useEffect(()=>{
    if(!sessionUid||auth.currentUser?.uid!==sessionUid){setTurns([]);setHistoryStatus("loading");setHistoryError("");return;}
    setTurns([]);setHistoryStatus("loading");setHistoryError("");
    const stop=watchAdvisorConversation(sessionUid,state=>{
      if(auth.currentUser?.uid!==sessionUid)return;
      if(state.status==="syncing"){setHistoryStatus("loading");return;}
      if(state.status==="error"){setHistoryStatus("error");setHistoryError(state.message);return;}
      setTurns(state.turns.map(turn=>({
        role:turn.role,text:turn.text,remote:turn.remote,privateIntent:turn.privateIntent,
        source:turn.source?safeCutoffSource(turn.source)||safeAdmissionAdvisorSource(turn.source):undefined,
        destination:safeAdvisorDestination(turn.destination),
        linkLabel:turn.linkLabel,
      })) as AdvisorDisplayTurn[]);
      setHistoryStatus("ready");setHistoryError("");
    });
    return stop;
  },[sessionUid]);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => { scrollAnchor.current?.scrollIntoView({ block: "nearest" }); }, [turns, loading]);
  useEffect(() => () => controllerRef.current?.abort(), []);
  async function send(raw = question) {
    if(loading||controllerRef.current)return;
    let message:string;
    try{message=prepareAdvisorMessage(raw);}catch(error){setNotice(error instanceof Error?error.message:"Câu hỏi chưa hợp lệ.");return;}
    const uid=auth.currentUser?.uid;
    if(!authenticated||!uid||uid!==sessionUid){setNotice("Bạn cần đăng nhập để trò chuyện với trợ lý CLA.");return;}
    if(historyStatus==="loading"){setNotice("CLA đang xác minh lịch sử trên Firestore. Bạn có thể nhập câu hỏi; hãy gửi lại khi quá trình xác minh hoàn tất.");return;}
    const ownerUid = uid!; // Guard above requires a verified, non-empty UID.

    async function storeLocal(answer:string,options:{privateIntent?:string;source?:string;destination?:string;linkLabel?:string}={}){
      setLoading(true);
      let turnId="";
      try{
        turnId=await createAdvisorTurn(ownerUid,message,pageContext,{remote:false,privateIntent:options.privateIntent??null});
        await completeAdvisorTurn(ownerUid,turnId,{
          answer,source:options.source??null,destination:options.destination??null,linkLabel:options.linkLabel??null,
        });
        if(auth.currentUser?.uid===ownerUid){setQuestion("");setNotice("");}
      }catch(error){
        if(turnId&&auth.currentUser?.uid===ownerUid){try{await failAdvisorTurn(ownerUid,turnId);}catch{/* preserve pending server record if Firestore is unavailable */}}
        throw error;
      }finally{setLoading(false);}
    }

    const previousPrivate = turns[turns.length - 1]?.privateIntent;
    const privateFollowup=Boolean(previousPrivate&&/^(vay|the|con|tiep|tai sao|vi sao|sao|neu|bao nhieu|lam sao|co nen|cu the|chi tiet|giai thich|them|tang)\b/i.test(message.normalize("NFD").replace(/[\u0300-\u036f]/g,"")));

    // Career guidance is grounded in this account's verified ORIGO/Seed profile.
    // Grades and NOESIS proxies are processed locally; no student profile is sent to Gemini.
    if(isPersonalCareerAdviceQuestion(message) || (previousPrivate === "career" && privateFollowup)){
      try{
        const savedCareerProfile=await loadCareerExplorationProfile(ownerUid);
        const local=answerPersonalCareerAdvice({
          ...(studentContext??{}),
          careerExploration:savedCareerProfile.profile,
          careerExplorationStatus:savedCareerProfile.status,
        }, ownerUid, message);
        await storeLocal(local.answer,{privateIntent: "career",destination:local.destination,linkLabel:local.linkLabel});
      }catch(error){setNotice(advisorFailureMessage(error,"Không thể đối chiếu hồ sơ hướng nghiệp. Hãy thử lại."));}
      return;
    }

    // Personal learning guidance uses this account's server-confirmed transcript and observed profile.
    // Dữ liệu học tập cá nhân, chỉ số nhận thức và tín hiệu thời gian được xử lý cục bộ, không gửi sang Gemini.
    if(isPersonalLearningAdviceQuestion(message)){
      try{
        const local=answerPersonalLearningAdvice(studentContext, ownerUid,{
          focusLowestSubject:isFocusLearningAdviceRequest(message),
          additionalDailyHours: additionalDailyStudyHours(message) ?? undefined, question: message,
        });
        await storeLocal(local.answer,{privateIntent: "learning",destination:local.destination,linkLabel:local.linkLabel});
      }catch(error){setNotice(advisorFailureMessage(error,"Không lưu được câu hỏi vào Firestore. Hãy thử lại."));}
      return;
    }

    const localIntent=advisorLocalIntent(message);
    if (previousPrivate === "learning" && privateFollowup) {
      try{
        const local=answerPersonalLearningAdvice(studentContext, ownerUid,{
          focusLowestSubject:isFocusLearningAdviceRequest(message),
          additionalDailyHours: additionalDailyStudyHours(message) ?? undefined, question: message,
        });
        await storeLocal(local.answer,{privateIntent: "learning",destination:local.destination,linkLabel:local.linkLabel});
      }catch(error){setNotice(advisorFailureMessage(error,"Không lưu được câu hỏi vào Firestore. Hãy thử lại."));}
      return;
    }
    if(localIntent||(privateFollowup&&previousPrivate!=="learning")){
      try{
        const intent=localIntent??"personal";
        const local=answerLocalDecision(intent,ownerUid,window.location.pathname);
        await storeLocal(local.answer,{privateIntent:intent,destination:local.destination,linkLabel:local.linkLabel});
      }catch(error){setNotice(advisorFailureMessage(error,"Không lưu được câu hỏi vào Firestore. Hãy thử lại."));}
      return;
    }
    const verified=answerVerifiedCutoff(message);
    if(verified){
      try{await storeLocal(verified.answer,{source:verified.source,destination:"/atlas/vietnam",linkLabel:"Xem Atlas"});}
      catch(error){setNotice(advisorFailureMessage(error,"Không lưu được câu hỏi vào Firestore. Hãy thử lại."));}
      return;
    }
    const knowledge=answerClaKnowledge(message);
    if(knowledge){
      try{await storeLocal(knowledge.answer);}
      catch(error){setNotice(advisorFailureMessage(error,"Không lưu được câu hỏi vào Firestore. Hãy thử lại."));}
      return;
    }
    const localRedirect = routeAdvisorQuestion(message);
    if(localRedirect){
      try{await storeLocal(localRedirect.answer,{source:localRedirect.source,destination:localRedirect.destination,linkLabel:localRedirect.label});}
      catch(error){setNotice(advisorFailureMessage(error,"Không lưu được câu hỏi vào Firestore. Hãy thử lại."));}
      return;
    }

    const past=normaliseAdvisorHistory(remoteAdvisorTurns(turns));
    let turnId="";
    setNotice("");setLoading(true);
    const controller=new AbortController();controllerRef.current=controller;
    const isCurrent = () => controllerRef.current === controller && !controller.signal.aborted && auth.currentUser?.uid === ownerUid;
    try{
      turnId=await createAdvisorTurn(ownerUid,message,pageContext,{remote:true});
      if (!isCurrent()) return;
      setQuestion("");
      const user=auth.currentUser;
      if(!user||user.uid!==ownerUid)throw new Error("Phiên đăng nhập đã hết hạn.");
      const token=await getIdToken(user);
      if (!isCurrent()) return;
      const response=await fetch(`${getClaApiBaseUrl()}/api/gemini-chat`,{
        method:"POST",signal:controller.signal,
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body: JSON.stringify({ version: 1, message, history: past, pageContext }),
      });
      const rawResponse=await response.text();
      if (!isCurrent()) return;
      if(rawResponse.length>15000)throw new Error("Phản hồi trợ lý vượt giới hạn an toàn.");
      let payload:{ok?:boolean;answer?:string;message?:string;destination?:unknown;linkLabel?:string;source?:unknown};
      try{payload=JSON.parse(rawResponse);}catch{throw new Error("Máy chủ trả HTML/văn bản thay vì JSON. Kiểm tra VITE_API_BASE_URL và deployment Vercel Gemini API.");}
      if(!response.ok||!payload.ok||typeof payload.answer!=="string")throw new Error(payload.message||`Chatbot chưa khả dụng (HTTP ${response.status}).`);
      const destination=safeAdvisorDestination(payload.destination);
      const source=safeCutoffSource(payload.source)||safeAdmissionAdvisorSource(payload.source);
      await completeAdvisorTurn(ownerUid,turnId,{
        answer:payload.answer.slice(0,4000),destination:destination??null,
        source:source??null,linkLabel:destination&&typeof payload.linkLabel==="string"?payload.linkLabel.slice(0,90):null,
      });
      if(isCurrent())setNotice("");
    }catch(error){
      if(turnId&&auth.currentUser?.uid===ownerUid){
        try{await failAdvisorTurn(ownerUid,turnId);}catch{/* pending Firestore turn remains visible and can be retried */}
      }
      if(isCurrent())setNotice(advisorFailureMessage(error,"Chưa kết nối được trợ lý Gemini."));
    }finally{
      if(controllerRef.current===controller){setLoading(false);controllerRef.current=null;}
    }
  }
  if (currentPath === "/" || currentPath === "/about" || currentPath === "/contact") return null;
  return <div className="cla-chat-root">
    {open && <section id="cla-advisor-dialog" className="cla-chat-panel" role="dialog" aria-modal="false" aria-label="Trợ lý CLA — trò chuyện trực tiếp" onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
      <header className="cla-chat-header">
        <img className="cla-chat-header-mascot" src={claChatMascot} alt="" aria-hidden="true" />
        <div className="cla-chat-header-copy"><strong>CLA Assistant</strong><span>Trợ lý học tập, hướng nghiệp và tuyển sinh</span><small>Đang ở: {pageContextLabel}</small></div>
        <button type="button" aria-label="Đóng trò chuyện" onClick={() => setOpen(false)}>×</button>
      </header>
      <div className="cla-chat-messages" role="log" aria-live="polite" aria-relevant="additions text">
        <p className="cla-chat-intro">Bạn có thể hỏi tự nhiên về điểm mạnh, điều cần cải thiện, phương pháp học, kế hoạch cá nhân, ngành học và tuyển sinh. Câu hỏi và phản hồi được lưu trong Firestore theo tài khoản để bạn có thể xem lại trên thiết bị khác. Với câu hỏi cá nhân, CLA đối chiếu hồ sơ ORIGO đã xác minh; dữ liệu học tập không được gửi sang Gemini. Thông tin tuyển sinh theo từng năm cần được đối chiếu với nguồn tuyển sinh chính thức.</p>
        {(authenticated ? turns : []).map((turn, index) => <div key={index} className={`cla-chat-message ${turn.role === "user" ? "is-user" : "is-model"}`}><span>{turn.role === "user" ? "Bạn" : "CLA"}</span><p>{turn.text}</p>{turn.source && <a className="cla-chat-context-link" href={turn.source} target="_blank" rel="noopener noreferrer">Nguồn công bố chính thức ↗</a>}{turn.destination && <a className="cla-chat-context-link" href={turn.destination}>{turn.linkLabel || "Mở chức năng liên quan"} ↗</a>}</div>)}
        {historyStatus==="loading" && authenticated && <p className="cla-chat-thinking" role="status">Đang tải lịch sử từ Firestore…</p>}
        {historyStatus==="error" && authenticated && <p className="cla-chat-notice" role="alert">{historyError}</p>}
        {loading && <p className="cla-chat-thinking" role="status">Đang tạo câu trả lời…</p>}
        <div ref={scrollAnchor} />
      </div>
      {!authenticated && <p className="cla-chat-auth-note">Đăng nhập để sử dụng trợ lý CLA. Bạn vẫn có thể đóng cửa sổ và tiếp tục thao tác trên website.</p>}
      {authenticated && historyStatus==="ready" && turns.length === 0 && <div className="cla-chat-suggestions-wrap"><span>GỢI Ý THEO TRANG ĐANG MỞ</span><div className="cla-chat-suggestions">{suggestions.map(value => <button type="button" key={value} onClick={() => void send(value)}>{value}</button>)}</div></div>}
      {notice && <p className="cla-chat-notice" role="alert">{notice}</p>}
      <form className="cla-chat-form" onSubmit={event => { event.preventDefault(); void send(); }}>
        <label htmlFor="cla-chat-input" className="sr-only">Câu hỏi cho trợ lý</label>
        <textarea
          id="cla-chat-input"
          ref={inputRef}
          rows={2}
          maxLength={1500}
          value={question}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
          placeholder={!authenticated ? "Đăng nhập để trò chuyện" : historyStatus === "error" ? "Nhập câu hỏi… (lịch sử chưa đồng bộ)" : "Hỏi về ngành, trường, tuyển sinh…"}
          disabled={loading || !authenticated}
        />
        <button
          type="submit"
          disabled={loading || !authenticated || historyStatus === "loading" || question.trim().length < 2}
        >{loading ? "Đang gửi" : "Gửi"}</button>
      </form>
      <div className="cla-chat-footer"><a href="/atlas/vietnam">Atlas</a><a href="/atlas/study-abroad">Du học</a><a href="/atlas/scholarships">Học bổng</a><button type="button" disabled={loading} onClick={() => { const owner=sessionUid; if(!owner||auth.currentUser?.uid!==owner)return; controllerRef.current?.abort();controllerRef.current=null;setLoading(false);setQuestion("");void clearAdvisorConversation(owner).then(()=>setNotice("Đã xóa lịch sử trò chuyện khỏi Firestore.")).catch(error=>setNotice(advisorFailureMessage(error,"Không xóa được lịch sử trên Firestore."))); }}>Xóa hội thoại</button></div>
    </section>}
    <button
      className={`cla-chat-launcher${open ? " is-open" : ""}`}
      type="button"
      title={open ? "Đóng trợ lý CLA" : "Hỏi đáp tuyển sinh cùng CLA"}
      aria-label={open ? "Đóng trợ lý CLA" : "Mở trợ lý CLA"}
      aria-expanded={open}
      aria-controls="cla-advisor-dialog"
      onClick={() => setOpen(value => !value)}
    >
      <img className="cla-chat-launcher-image" src={claChatMascot} alt="" aria-hidden="true" />
      {open && <span className="cla-chat-launcher-close" aria-hidden="true">×</span>}
    </button>
  </div>;
}
