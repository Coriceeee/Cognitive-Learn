import ModuleSectionNav from "../../components/common/ModuleSectionNav";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import { collection, doc, getDocFromServer, getDocsFromServer, limit, query, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import appLogo from "../../assets/logo cla.webp";
import UserMenu from "../../components/common/UserMenu";
import "../../styles.css";
import { isCurrentAccountInspection } from "./services/realtimeReadPolicy";
import { isCurrentPushDeviceRegistered } from "../../lib/companionWebPush";

type Row = { label: string; status: "Đã lưu" | "Chưa lưu" | "Chưa kiểm tra" | "Chưa thể đồng bộ" };
type Source={label:string;collection?:string;child?:string;queryField?:string;relatedCollection?:string;check?:"current-push-device"};
type UserDataExportResponse = { filename:string; json:string; sha256:string; documentCount:number; byteLength:number; exportedAt:string; storageStatus:string };
type UserDataErasureResponse = { status:"DELETED"; requestId:string; deletedDocumentCount:number; storageStatus:string };
const userDataExportEnabled = import.meta.env.VITE_CLA_USER_DATA_EXPORT_ENABLED === "true";
const accountErasureEnabled = import.meta.env.VITE_CLA_ACCOUNT_ERASURE_ENABLED === "true";
const sources:Source[]=[
  {label:"Thông tin tài khoản",collection:"users"},
  {label:"Đồng ý và quyền riêng tư",collection:"student_consents"},
  {label:"Hồ sơ học tập",collection:"learning_profiles"},
  {label:"Bảng điểm",collection:"student_transcripts"},
  {label:"Lịch sử phân tích",collection:"learning_profiles",child:"cognitive_history"},
  {label:"Bằng chứng phân tích NOESIS",collection:"users",child:"noesis_evidence_records"},
  {label:"Biên nhận xóa bằng chứng",collection:"users",child:"noesis_evidence_erasure_receipts"},
  {label:"Kho ngành và trường cá nhân",collection:"atlas_workspaces"},
  {label:"Hồ sơ hướng nghiệp cá nhân",collection:"career_exploration_profiles"},
  {label:"Bản nháp nguyện vọng",collection:"atlas_aspiration_drafts"},
  {label:"Kế hoạch học tập",collection:"orion_drafts"},
  {label:"Theo dõi tiến độ",collection:"pulse_drafts"},
  {label:"Hỗ trợ tài chính",collection:"haven_drafts"},
  {label:"Lịch thi cá nhân",collection:"exam_calendars"},
  {label:"Tiến độ hướng dẫn và tùy chọn",collection:"student_preferences"},
  {label:"Lịch sử trò chuyện CLA",collection:"advisor_conversations",child:"turns"},
  {label:"Đồng hành học tập",collection:"daily_companion"},
  {label:"Thiết bị này nhận nhắc nền",collection:"companion_push_devices",check:"current-push-device"},
  {label:"Thiết bị nhận nhắc nền",collection:"companion_push_devices",child:"subscriptions"},
  {label:"Chu kỳ hành trình",collection:"learning_journeys",child:"cycles"},
  {label:"Trạng thái hành trình",collection:"learning_journeys",child:"state"},
  {label:"Khai báo đo lường",collection:"learning_journeys",child:"measurement_declarations"},
  {label:"Bằng chứng quy trình",collection:"pipeline_evidence",child:"checks"},
  {label:"Liên kết chia sẻ hồ sơ",collection:"student_links",queryField:"studentId"},
  {label:"Báo cáo đã chia sẻ",collection:"student_links",queryField:"studentId",relatedCollection:"student_shared_reports"},
];

/** Student-friendly status view. Technical collection names and project identifiers stay private. */
export default function StudentStorageStatusPage() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [rows, setRows] = useState<Row[]>(sources.map(({label}): Row => ({ label, status: "Chưa kiểm tra" })));
  const [busy, setBusy] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string>("");
  const [exportBusy,setExportBusy]=useState(false);
  const [deleteBusy,setDeleteBusy]=useState(false);
  const [deleteConfirmation,setDeleteConfirmation]=useState("");
  const [deleteRequestId,setDeleteRequestId]=useState("");
  const [lifecycleNotice,setLifecycleNotice]=useState("");
  const generation = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const stop = onAuthStateChanged(auth, next => {
      ++generation.current;
      setUser(next);
      // Do not display one student's saved-record statuses to the next student.
      setRows(sources.map(({label}): Row => ({ label, status: "Chưa kiểm tra" })));
      setCheckedAt("");
      setBusy(false);
    }, () => {
      ++generation.current;
      setUser(null); setRows(sources.map(({label}): Row => ({ label, status: "Chưa kiểm tra" })));
      setCheckedAt(""); setBusy(false);
    });
    return () => { mounted.current = false; ++generation.current; stop(); };
  }, []);

  async function inspect() {
    if (!user || busy || auth.currentUser?.uid !== user.uid) return;
    const uid = user.uid;
    const requestGeneration = ++generation.current;
    const isCurrent = () => mounted.current && isCurrentAccountInspection(
      uid, auth.currentUser?.uid, requestGeneration, generation.current);
    setBusy(true);
    try {
      const results=await Promise.all(sources.map(async (source:Source):Promise<Row>=>{
        try{
          if(source.check==="current-push-device"){
            const active=await isCurrentPushDeviceRegistered(uid);
            return {label:source.label,status:active?"Đã lưu":"Chưa lưu"};
          }
          if(!source.collection)return {label:source.label,status:"Chưa thể đồng bộ"};
          if(source.child){
            const snap=await getDocsFromServer(query(collection(db,source.collection,uid,source.child),limit(1)));
            return {label:source.label,status:snap.empty?"Chưa lưu":"Đã lưu"};
          }
          if(source.queryField){
            const snap=await getDocsFromServer(query(collection(db,source.collection),where(source.queryField,"==",uid),limit(40)));
            const relatedCollection=source.relatedCollection;
            if(!relatedCollection)return {label:source.label,status:snap.empty?"Chưa lưu":"Đã lưu"};
            const related=await Promise.all(snap.docs.map(item=>getDocFromServer(doc(db,relatedCollection,item.id))));
            return {label:source.label,status:related.some(item=>item.exists())?"Đã lưu":"Chưa lưu"};
          }
          const snap=await getDocFromServer(doc(db,source.collection,uid));
          return {label:source.label,status:snap.exists()?"Đã lưu":"Chưa lưu"};
        }catch{return {label:source.label,status:"Chưa thể đồng bộ"};}
      }));
      if (!isCurrent()) return;
      setRows(results);
      setCheckedAt(new Date().toLocaleString("vi-VN"));
    } finally {
      if (isCurrent()) setBusy(false);
    }
  }


  async function exportUserData() {
    const owner = auth.currentUser;
    if (!user || !owner || owner.uid !== user.uid || exportBusy || !userDataExportEnabled) return;
    setExportBusy(true);
    setLifecycleNotice("");
    try {
      const callable = httpsCallable<{schemaVersion:number},UserDataExportResponse>(
        getFunctions(auth.app,"asia-southeast1"),"claExportStudentData",
      );
      const result = await callable({schemaVersion:1});
      const payload = result.data;
      if (typeof payload.json !== "string" || !payload.json.trim()
        || payload.json.length > 4 * 1024 * 1024 || typeof payload.sha256 !== "string"
        || !Number.isSafeInteger(payload.byteLength)) {
        throw new Error("INVALID_EXPORT_RESPONSE");
      }
      const exportBytes = new TextEncoder().encode(payload.json);
      const digest = await crypto.subtle.digest("SHA-256",exportBytes);
      const localHash = Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
      if (exportBytes.byteLength !== payload.byteLength || localHash !== payload.sha256.toLowerCase()) {
        throw new Error("EXPORT_INTEGRITY_CHECK_FAILED");
      }
      const blob = new Blob([payload.json],{type:"application/json;charset=utf-8"});
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = payload.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl),30000);
      setLifecycleNotice(`Đã tạo bản xuất ${payload.documentCount} tài liệu. SHA-256: ${payload.sha256}`);
    } catch (error) {
      const message = String((error as {message?:string})?.message ?? "");
      setLifecycleNotice(message.includes("RECENT_AUTH_REQUIRED")
        ? "Phiên đăng nhập đã cũ. Hãy đăng nhập lại rồi thực hiện xuất dữ liệu."
        : "Chưa thể xuất dữ liệu. Máy chủ có thể chưa được bật hoặc bản xuất vượt giới hạn an toàn.");
    } finally {
      setExportBusy(false);
    }
  }

  async function eraseUserAccount() {
    const owner = auth.currentUser;
    if (!user || !owner || owner.uid !== user.uid || deleteBusy || !accountErasureEnabled
      || deleteConfirmation.trim() !== "XÓA TÀI KHOẢN") return;
    const confirmed = window.confirm(
      "Thao tác này sẽ xóa tài khoản và dữ liệu cá nhân trên hệ thống, không thể hoàn tác. Hãy xuất dữ liệu trước nếu bạn cần lưu bản sao. Tiếp tục?",
    );
    if (!confirmed) return;
    const requestId = deleteRequestId || crypto.randomUUID();
    setDeleteRequestId(requestId);
    setDeleteBusy(true);
    setLifecycleNotice("");
    try {
      const callable = httpsCallable<
        {schemaVersion:number;requestId:string;confirmation:string},
        UserDataErasureResponse
      >(getFunctions(auth.app,"asia-southeast1"),"claDeleteStudentAccount");
      const result = await callable({
        schemaVersion:1,
        requestId,
        confirmation:"DELETE_MY_CLA_ACCOUNT",
      });
      if (result.data.status !== "DELETED") throw new Error("ERASURE_NOT_CONFIRMED");
      setLifecycleNotice("Tài khoản và dữ liệu đã được xử lý xóa. Đang đăng xuất…");
      await signOut(auth);
      window.location.assign("/");
    } catch (error) {
      const message = String((error as {message?:string})?.message ?? "");
      setLifecycleNotice(message.includes("RECENT_AUTH_REQUIRED")
        ? "Phiên đăng nhập đã cũ. Hãy đăng nhập lại rồi gửi yêu cầu xóa ngay."
        : message.includes("ACCOUNT_ERASURE_DISABLED")
          ? "Chức năng xóa tài khoản chưa được bật trên máy chủ."
          : `Chưa thể hoàn tất xóa dữ liệu. Có thể thử lại bằng cùng mã yêu cầu ${requestId}.`);
    } finally {
      setDeleteBusy(false);
    }
  }

  const savedCount = rows.filter(row => row.status === "Đã lưu").length;
  return (
    <main className="profile-page cla-transcript-page">
      <div className="profile-floating-header">
        <a className="profile-home-logo" href="/origo"><img src={appLogo} alt="Cognitive Learn" /></a>
        <UserMenu />
      </div>
      <section className="profile-shell cla-my-data-page">
        <ModuleSectionNav moduleKey="seed" />
        <header className="profile-head">
          <span>HỒ SƠ CỦA BẠN · ĐỒNG BỘ DỮ LIỆU</span>
          <h1>Dữ liệu của tôi</h1>
          <p>Kiểm tra các nhóm dữ liệu cá nhân được lưu trong tài khoản của bạn. Chỉ dữ liệu thuộc tài khoản đang đăng nhập mới được kiểm tra; nhóm chưa phát sinh dữ liệu sẽ hiển thị “Chưa lưu”.</p>
        </header>
        <div className="cla-my-data-summary">
          <strong>{savedCount}/{rows.length}</strong>
          <span>nhóm dữ liệu đã lưu</span>
          <button type="button" disabled={!user || busy} onClick={() => void inspect()}>
            {busy ? "Đang kiểm tra…" : "Kiểm tra trạng thái đồng bộ"}
          </button>
        </div>
        {!user && <p role="status">Hãy đăng nhập để xem trạng thái dữ liệu.</p>}
        <div className="cla-my-data-grid">
          {rows.map(row => (
            <article key={row.label} className="cla-my-data-card">
              <span>{row.label}</span>
              <strong className={`is-${row.status === "Đã lưu" ? "saved" : row.status === "Chưa thể đồng bộ" ? "error" : "pending"}`}>{row.status}</strong>
            </article>
          ))}
        </div>
        {checkedAt && <p className="cla-my-data-footnote">Lần kiểm tra gần nhất: {checkedAt}. Trạng thái này chỉ xác nhận khả năng đọc dữ liệu, không thay thế việc kiểm tra nội dung hồ sơ.</p>}
        <section className="cla-my-data-actions" aria-labelledby="cla-my-data-actions-title">
          <h2 id="cla-my-data-actions-title">Quyền dữ liệu của bạn</h2>
          <p>Xuất bản sao dữ liệu cá nhân hoặc yêu cầu xóa tài khoản. Các thao tác chỉ hoạt động khi dịch vụ quyền riêng tư đã được cấu hình và phê duyệt.</p>
          <div className="cla-my-data-action-row">
            <div>
              <strong>Xuất dữ liệu của tôi</strong>
              <small>Tải bản JSON từ dữ liệu đã được hệ thống xác nhận. Bản xuất không nhúng tệp đính kèm dạng nhị phân.</small>
            </div>
            <button type="button" disabled={!user || !userDataExportEnabled || exportBusy} onClick={() => void exportUserData()}>
              {exportBusy ? "Đang tạo bản xuất…" : "Xuất dữ liệu"}
            </button>
          </div>
          <div className="cla-my-data-action-row cla-my-data-action-row--danger">
            <div>
              <strong>Xóa tài khoản và dữ liệu</strong>
              <small>Không thể hoàn tác. Nên xuất dữ liệu trước khi tiếp tục.</small>
            </div>
            <div className="cla-my-data-delete-control">
              <label htmlFor="cla-delete-account-confirm">Nhập chính xác: XÓA TÀI KHOẢN</label>
              <input id="cla-delete-account-confirm" value={deleteConfirmation} onChange={event=>setDeleteConfirmation(event.target.value)} placeholder="XÓA TÀI KHOẢN" autoComplete="off" />
              <button type="button" disabled={!user || !accountErasureEnabled || deleteBusy || deleteConfirmation.trim()!=="XÓA TÀI KHOẢN"} onClick={() => void eraseUserAccount()}>
                {deleteBusy ? "Đang xử lý…" : "Xóa tài khoản"}
              </button>
            </div>
          </div>
          {lifecycleNotice && <p role="status" aria-live="polite" className="cla-my-data-footnote">{lifecycleNotice}</p>}
          {(!userDataExportEnabled || !accountErasureEnabled) && <p className="cla-my-data-footnote">Một hoặc nhiều chức năng quyền dữ liệu đang bị khóa trên môi trường này; nút tương ứng sẽ không thực hiện thao tác.</p>}
        </section>
        <p><a href="/origo/transcript">Bảng điểm</a> · <a href="/origo/profile">Hồ sơ học tập</a> · <a href="/student">Dashboard</a> · <a href="/student/consent">Quyền dữ liệu</a> · <a href="/cla-privacy.html">Thông báo và liên hệ hỗ trợ</a></p>
      </section>
    </main>
  );
}
