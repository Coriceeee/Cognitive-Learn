import ModuleSectionNav from "../../components/common/ModuleSectionNav";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { collection, doc, getDocFromServer, getDocsFromServer, limit, query, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import appLogo from "../../assets/logo cla.webp";
import UserMenu from "../../components/common/UserMenu";
import "../../styles.css";
import { isCurrentAccountInspection } from "./services/realtimeReadPolicy";

type Row = { label: string; status: "Đã lưu" | "Chưa lưu" | "Chưa kiểm tra" | "Chưa thể đồng bộ" };
type Source={label:string;collection:string;child?:string;queryField?:string;relatedCollection?:string};
const sources:Source[]=[
  {label:"Thông tin tài khoản",collection:"users"},
  {label:"Đồng ý và quyền riêng tư",collection:"student_consents"},
  {label:"Hồ sơ học tập",collection:"learning_profiles"},
  {label:"Bảng điểm",collection:"student_transcripts"},
  {label:"Lịch sử phân tích",collection:"learning_profiles",child:"cognitive_history"},
  {label:"Bằng chứng phân tích NOESIS",collection:"users",child:"noesis_evidence_records"},
  {label:"Biên nhận xóa bằng chứng",collection:"users",child:"noesis_evidence_erasure_receipts"},
  {label:"Kho ngành và trường cá nhân",collection:"atlas_workspaces"},
  {label:"Bản nháp nguyện vọng",collection:"atlas_aspiration_drafts"},
  {label:"Kế hoạch học tập",collection:"orion_drafts"},
  {label:"Theo dõi tiến độ",collection:"pulse_drafts"},
  {label:"Hỗ trợ tài chính",collection:"haven_drafts"},
  {label:"Lịch thi cá nhân",collection:"exam_calendars"},
  {label:"Tiến độ hướng dẫn và tùy chọn",collection:"student_preferences"},
  {label:"Lịch sử trò chuyện CLA",collection:"advisor_conversations",child:"turns"},
  {label:"Đồng hành học tập",collection:"daily_companion"},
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
          <p>Kiểm tra các nhóm dữ liệu cá nhân được lưu trên Firestore. Chỉ dữ liệu thuộc tài khoản đang đăng nhập mới được kiểm tra; nhóm chưa phát sinh dữ liệu sẽ hiển thị “Chưa lưu”.</p>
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
        <p><a href="/origo/transcript">Bảng điểm</a> · <a href="/origo/profile">Hồ sơ học tập</a> · <a href="/student">Dashboard</a></p>
      </section>
    </main>
  );
}
