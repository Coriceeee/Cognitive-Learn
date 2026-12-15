import { pushAppNotice } from "../../lib/appNotices";
import { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { watchExamCalendar, saveExamCalendar } from "../../lib/examCalendarRepository";
import { DraftConflictError } from "../../lib/draftRevision";
import {
  EXAM_CATALOG, EXAM_CALENDAR_MAX_ITEMS, createExamReminder, daysUntil, examAlerts,
  formatExamDate, isExamCalendarDocument, isExamReminder, isValidDay, localDayKey,
  safeExamUrl, upsertExamReminder,
  type ExamCode, type ExamReminder, type ExamCalendarDocument,
} from "../../lib/examCalendar";

const catalogFor = (code: ExamCode) => EXAM_CATALOG.find(e => e.code === code);
const makeId = () => typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
  ? crypto.randomUUID() : `exam_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

function isFirestorePermissionDenied(error: unknown): boolean {
  if (error instanceof Error && error.message.startsWith("Firestore từ chối")) return true;
  return Boolean(error && typeof error === "object" && "code" in error
    && (error as {code?: unknown}).code === "permission-denied");
}

export default function ExamReminderBoard() {
  const [uid,setUid]=useState("");
  const [ready,setReady]=useState(false);
  const [storageStatus,setStorageStatus]=useState<"loading"|"ready"|"error"|"signed-out">("loading");
  const [storageError,setStorageError]=useState("");
  const [retryToken,setRetryToken]=useState(0);
  const [saving,setSaving]=useState(false);
  const [events,setEvents]=useState<ExamReminder[]>([]);
  const [notice,setNotice]=useState("");
  const [editId,setEditId]=useState<string|null>(null);
  const [draft,setDraft]=useState<ExamReminder|null>(null);
  const [today,setToday]=useState(()=>localDayKey(new Date()));
  const eventsRef=useRef<ExamReminder[]>([]);
  const revisionRef=useRef(0);
  const saveQueue=useRef(Promise.resolve());
  const authEpoch=useRef(0);

  useEffect(() => {
    const interval = window.setInterval(() => setToday(localDayKey(new Date())), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let mounted=true;
    let stopCalendar:(()=>void)|undefined;
    const stopAuth=onAuthStateChanged(auth,user=>{
      const epoch=++authEpoch.current;
      stopCalendar?.();stopCalendar=undefined;
      setReady(false);setUid(user?.uid??"");setEvents([]);eventsRef.current=[];
      revisionRef.current=0;setEditId(null);setDraft(null);setNotice("");setStorageError("");
      if(!user){setStorageStatus("signed-out");setReady(true);return;}
      const owner=user.uid;
      setStorageStatus("loading");
      stopCalendar=watchExamCalendar(owner,state=>{
        if(!mounted||epoch!==authEpoch.current||auth.currentUser?.uid!==owner)return;
        if(state.status==="syncing"){setReady(false);setStorageStatus("loading");return;}
        if(state.status==="error"){
          // A denied or invalid server read is not an empty calendar. Clear unverified
          // values and hide editing controls until a fresh server read succeeds.
          eventsRef.current=[];setEvents([]);revisionRef.current=0;setEditId(null);setDraft(null);
          setReady(true);setStorageStatus("error");setStorageError(state.message);return;
        }
        eventsRef.current=state.events;setEvents(state.events);revisionRef.current=state.revision;
        setStorageError("");setStorageStatus("ready");setReady(true);
      });
    });
    return ()=>{mounted=false;authEpoch.current++;stopCalendar?.();stopAuth();};
  },[retryToken]);

  async function persist(next:ExamReminder[],message="Đã lưu lịch thi vào Firestore."):Promise<boolean>{
    const owner=uid,epoch=authEpoch.current;
    if(!owner||auth.currentUser?.uid!==owner){setNotice("Cần đăng nhập đúng tài khoản học sinh.");return false;}
    if(storageStatus!=="ready"){setNotice("Firestore chưa xác nhận dữ liệu. Lịch chưa được lưu.");return false;}
    const data:ExamCalendarDocument={schemaVersion:1,userId:owner,events:next};
    if(!isExamCalendarDocument(data,owner)){setNotice("Dữ liệu lịch không hợp lệ; chưa lưu.");return false;}
    // Keep the latest queued edit as the base for the next keystroke/add/remove
    // while earlier Firestore transactions are still awaiting acknowledgement.
    eventsRef.current=next;
    const task=saveQueue.current.then(async()=>{
      if(epoch!==authEpoch.current||auth.currentUser?.uid!==owner)throw new Error("Phiên tài khoản đã thay đổi; hủy lưu lịch.");
      setSaving(true);
      const revision=await saveExamCalendar(owner,next,revisionRef.current);
      if(epoch!==authEpoch.current||auth.currentUser?.uid!==owner)return false;
      revisionRef.current=revision;eventsRef.current=next;setEvents(next);
      setNotice(message);pushAppNotice({kind:"success",title:"Đã cập nhật lịch thi",detail:message});
      return true;
    }).catch(error=>{
      if(epoch===authEpoch.current&&auth.currentUser?.uid===owner){
        if(isFirestorePermissionDenied(error)||error instanceof DraftConflictError){
          const message=error instanceof DraftConflictError
            ?"Lịch thi đã được thay đổi trên thiết bị khác. Hãy tải lại dữ liệu từ máy chủ trước khi tiếp tục."
            :isFirestorePermissionDenied(error)?"Firestore từ chối lưu lịch thi. Kiểm tra trạng thái tài khoản, quyền sử dụng sản phẩm và Rules CP143 của exam_calendars."
            :error instanceof Error?error.message:"Không lưu được lịch thi vào Firestore.";
          eventsRef.current=[];setEvents([]);revisionRef.current=0;setEditId(null);setDraft(null);
          setStorageStatus("error");setStorageError(message);setNotice("");
        }else setNotice(error instanceof Error?error.message:"Không lưu được lịch thi vào Firestore.");
      }
      return false;
    }).finally(()=>{if(epoch===authEpoch.current)setSaving(false);});
    saveQueue.current=task.then(()=>undefined,()=>undefined);
    return task;
  }

  async function add(code:ExamCode){
    try{
      const item=createExamReminder(code,makeId());
      const next=upsertExamReminder(eventsRef.current,item);
      if(await persist(next,"Đã thêm kỳ thi vào Firestore. Hãy nhập ngày theo thông báo của đơn vị tổ chức.")){setEditId(item.id);setDraft(item);}
    }catch(error){setNotice(error instanceof Error?error.message:"Không thêm được kỳ thi.");}
  }

  function edit(item: ExamReminder) {
    if (editId === item.id) { setEditId(null); setDraft(null); return; }
    setEditId(item.id);
    setDraft({...item});
    setNotice("");
  }

  // Save every valid edit immediately so navigating away never discards a completed field.
  // Invalid intermediate values stay in the editor and are not written over the last valid record.
  function updateDraft(nextDraft:ExamReminder){
    setDraft(nextDraft);
    if(!uid||auth.currentUser?.uid!==uid||storageStatus!=="ready"||!isExamReminder(nextDraft))return;
    try{void persist(upsertExamReminder(eventsRef.current,nextDraft),"Đã tự động lưu thay đổi lên Firestore.");}
    catch(error){setNotice(error instanceof Error?error.message:"Không cập nhật được lịch thi.");}
  }

  async function saveDraft(){
    if(!draft)return;
    if(!isExamReminder(draft)){setNotice("Chưa lưu: kiểm tra tên, ngày thi, hạn đăng ký (không sau ngày thi) và đường dẫn phải bắt đầu bằng HTTPS.");return;}
    try{if(await persist(upsertExamReminder(eventsRef.current,draft))){setEditId(null);setDraft(null);}}
    catch(error){setNotice(error instanceof Error?error.message:"Không lưu được thay đổi.");}
  }

  async function remove(item:ExamReminder){
    if(await persist(eventsRef.current.filter(x=>x.id!==item.id),`Đã xóa ${item.title} khỏi lịch thi trên Firestore.`)){setEditId(null);setDraft(null);}
  }

  function retryLoad(){
    setNotice("");setStorageError("");setReady(false);setStorageStatus("loading");
    setRetryToken(value=>value+1);
  }

  const sorted = useMemo(() => [...events].sort((a,b) => {
    const aDay = [a.registrationDone ? "" : a.registrationDeadline,a.examDate].filter(isValidDay).filter(d => d >= today).sort()[0] ?? "9999-12-31";
    const bDay = [b.registrationDone ? "" : b.registrationDeadline,b.examDate].filter(isValidDay).filter(d => d >= today).sort()[0] ?? "9999-12-31";
    return aDay.localeCompare(bDay) || a.title.localeCompare(b.title);
  }), [events,today]);
  const alerts = useMemo(() => examAlerts(events,today), [events,today]);

  // At most once per milestone / day / signed-in UID in this browser tab.
  useEffect(() => {
    if (!ready || !uid || auth.currentUser?.uid !== uid || !alerts.length) return;
    const next = alerts[0];
    const key = `cla-exam-notice-v1:${uid}:${today}:${next.eventId}:${next.kind}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch { /* Storage blocked: in-memory notification dedupe still applies. */ }
    pushAppNotice({
      kind:"reminder", title:"Có mốc thi sắp đến",
      detail:`${next.days === 0 ? "Hôm nay" : `Còn ${next.days} ngày`}: ${next.label.toLowerCase()} — ${next.title}. Hãy đối chiếu lịch với đơn vị tổ chức.`,
      dedupeKey:key,
    });
  }, [ready, uid, today, alerts]);

  return <section id="cla-exam-reminders" className="cla-exam-board" aria-labelledby="cla-exam-title">
    <div className="cla-exam-heading">
      <div>
        <span className="cla-exam-eyebrow">EXAM HORIZON / PERSONAL SETTINGS</span>
        <h2 id="cla-exam-title">Thiết lập lịch thi</h2>
        <p>Chọn kỳ thi, cập nhật ngày thi và hạn đăng ký. Những mốc sắp đến sẽ tự xuất hiện trên trang tổng quan.</p>
      </div>
      <div className="cla-exam-settings-meta" aria-label="Số kỳ thi đang theo dõi">
        <strong>{events.length}</strong><span>/ {EXAM_CALENDAR_MAX_ITEMS} KỲ THI ĐÃ CHỌN</span>
      </div>
    </div>
    <a className="cla-exam-back-home" href="/student">← Xem lịch thi trên tổng quan</a>
    {!ready && <p role="status">Đang tải lịch thi theo tài khoản…</p>}
    {ready && !uid && <p role="status">Đăng nhập tài khoản học sinh để chọn và lưu lịch thi.</p>}
    {ready && uid && storageStatus === "error" && <div className="cla-exam-error-state" role="alert">
      <strong>Không thể xác minh lịch thi trên máy chủ.</strong>
      <p>{storageError || "Firestore chưa xác nhận quyền đọc dữ liệu lịch thi."}</p>
      <p>Để tránh hiểu nhầm lịch trống, CLA tạm ẩn danh sách và các thao tác thêm, sửa, xóa cho đến khi đọc được dữ liệu đã lưu.</p>
      <button type="button" onClick={retryLoad}>Thử tải lại</button>
    </div>}
    {ready && uid && storageStatus === "ready" && <>
      {events.length === 0 && <div className="cla-exam-empty">Chưa theo dõi kỳ thi nào. Bạn có thể chọn HSA, V-ACT, TSA, V-SAT hoặc chứng chỉ bên dưới.</div>}
      {events.length > 0 && <div className="cla-exam-items">
        {sorted.map(item => {
          const examRemaining = daysUntil(item.examDate,today);
          const registrationRemaining = item.registrationDone ? null : daysUntil(item.registrationDeadline,today);
          const active = editId === item.id;
          const officialPortal = catalogFor(item.code)?.portal ?? "";
          return <article key={item.id} className={`cla-exam-item ${examRemaining !== null && examRemaining <= 7 && examRemaining >= 0 ? "is-soon" : ""}`}>
            <div className="cla-exam-item-top">
              <div><strong>{item.title}</strong><small>{catalogFor(item.code)?.detail}</small></div>
              <span className="cla-exam-time">{examRemaining === null ? "Chưa đặt ngày" : examRemaining === 0 ? "Thi hôm nay" : examRemaining > 0 ? `Còn ${examRemaining} ngày` : `Đã qua ${-examRemaining} ngày`}</span>
            </div>
            <div className="cla-exam-item-meta">
              <span>Ngày thi: <b>{formatExamDate(item.examDate)}</b></span>
              <span>Hạn đăng ký: <b>{item.registrationDone ? "Đã đăng ký" : formatExamDate(item.registrationDeadline)}</b>
                {registrationRemaining !== null && registrationRemaining >= 0 && !item.registrationDone ? ` · còn ${registrationRemaining} ngày` : registrationRemaining !== null && registrationRemaining < 0 && !item.registrationDone ? " · mốc đã qua, cần kiểm tra lại" : ""}</span>
            </div>
            <div className="cla-exam-actions">
              <button type="button" onClick={() => edit(item)} aria-expanded={active}>{active ? "Thu gọn" : "Sửa lịch / đợt thi"}</button>
              <button type="button" className="cla-exam-remove" onClick={() => void remove(item)} aria-label={`Ẩn ${item.title}`}>Ẩn khỏi bảng</button>
              {officialPortal && <a href={officialPortal} target="_blank" rel="noopener noreferrer">Tra cứu cổng kỳ thi</a>}
              {safeExamUrl(item.sourceUrl) && <a href={safeExamUrl(item.sourceUrl)} target="_blank" rel="noopener noreferrer">Mở nguồn bạn lưu</a>}
            </div>
            {active && draft && <div className="cla-exam-editor">
              <label>Tên đợt thi / tên kỳ thi<input aria-label={`Tên kỳ thi ${item.title}`} value={draft.title} maxLength={100} onChange={e => updateDraft({...draft,title:e.target.value})} /></label>
              <label>Ngày thi theo giấy báo / thông báo<input aria-label={`Ngày thi ${item.title}`} type="date" min="2020-01-01" max="2099-12-31" value={draft.examDate} onChange={e => updateDraft({...draft,examDate:e.target.value})}/></label>
              <label>Hạn đăng ký (nếu có)<input aria-label={`Hạn đăng ký ${item.title}`} type="date" min="2020-01-01" max="2099-12-31" value={draft.registrationDeadline} onChange={e => updateDraft({...draft,registrationDeadline:e.target.value})}/></label>
              <label>Link thông báo (HTTPS, nếu có)<input aria-label={`Nguồn ${item.title}`} type="url" placeholder="https://..." maxLength={600} value={draft.sourceUrl} onChange={e => updateDraft({...draft,sourceUrl:e.target.value})}/></label>
              <label className="cla-exam-done"><input type="checkbox" checked={draft.registrationDone} onChange={e => updateDraft({...draft,registrationDone:e.target.checked})}/> Đã hoàn tất đăng ký kỳ thi này</label>
              <div className="cla-exam-editor-actions"><button type="button" onClick={saveDraft}>Lưu thay đổi</button><button type="button" className="cancel" onClick={() => {setEditId(null);setDraft(null);}}>Hủy</button></div>
              <p className="cla-exam-help">Các thay đổi hợp lệ được tự động lưu lên Firestore khi máy chủ xác nhận. Bạn vẫn có thể bấm “Lưu thay đổi” để hoàn tất chỉnh sửa. Ngày và link do bạn nhập, chưa được CLA xác minh. Nếu thi nhiều đợt, hãy thêm nhiều lần cùng loại kỳ thi.</p>
            </div>}
          </article>;
        })}
      </div>}
      <details className="cla-exam-chooser" open={events.length === 0 ? true : undefined}>
        <summary>+ Thêm kỳ thi / đợt thi cần theo dõi ({events.length}/{EXAM_CALENDAR_MAX_ITEMS})</summary>
        <div className="cla-exam-catalog">
          {EXAM_CATALOG.map(option => <button type="button" key={option.code} disabled={events.length >= EXAM_CALENDAR_MAX_ITEMS} onClick={() => void add(option.code)}>
            <strong>+ {option.label}</strong><small>{option.detail}</small>
          </button>)}
        </div>
      </details>
      {saving && <p role="status" className="cla-exam-notice">Đang lưu thay đổi lên Firestore…</p>}
      {notice && <p role="status" className="cla-exam-notice">{notice}</p>}
      <p className="cla-exam-privacy">Lịch cá nhân được lưu và đồng bộ trên Firestore theo tài khoản của bạn. CLA chỉ nhắc khi bạn mở trang; <strong>chưa gửi push nền cho lịch thi</strong>. Ngày thi/hạn đăng ký do bạn nhập, chưa được CLA xác minh — hãy đối chiếu thông báo chính thức trước khi đăng ký.</p>
    </>}
  </section>;
}
