import { studentDecisionLedger, pinDecisionHandoff } from "../../../lib/studentDecisionSnapshot";
import {useEffect, useMemo, useRef, useState} from 'react';
import {onAuthStateChanged} from 'firebase/auth';
import {auth} from '../../../lib/firebase';
import {readAtlasAspirationDraft, writeAtlasAspirationDraft, clearAtlasAspirationDraft} from '../../../lib/atlasAspirationDraftSession';
import {loadAtlasAspirationDraft, saveAtlasAspirationDraft} from '../../../lib/atlasAspirationDraftRepository';
import {DraftConflictError} from '../../../lib/draftRevision';
import '../../../lib/atlasAspirationDraftAuthBridge';
import {navigateTo} from '../../../lib/clientNavigation';
import {stageAdmissionGoal, clearAdmissionGoal} from '../../../lib/admissionGoalHandoff';
import {filterNationalPathways,officialPathwaySchools,pathwayStatusLabel,type PathwayEntry} from '../../../lib/nationalAdmissionPathways2026';
import {ADMISSION_POLICY_2026} from '../../../lib/aspirationPlanner';
import {addDraftChoice, createManualDraftChoice, createNationalDraftChoice,
  makeAspirationDraftExport, importAspirationDraftExport, moveDraftChoice, removeDraftChoice, reviewAspirationDraft,
  type AspirationDraftChoice} from '../../../lib/atlasAspirationDraft2026';

/** Learner-controlled worksheet. Account-scoped persistence; never an official submission. */
export default function AtlasAspirationDraftEditor({entries,sourceRevision}:{entries:readonly PathwayEntry[];sourceRevision:string}) {
  const ownerUidRef=useRef(auth.currentUser?.uid ?? '');
  const [items,setItems]=useState<AspirationDraftChoice[]>(()=>readAtlasAspirationDraft(ownerUidRef.current));
  const [storageStatus,setStorageStatus]=useState<'loading'|'ready'|'saving'|'error'|'signed-out'>(ownerUidRef.current?'loading':'signed-out');
  const revisionRef=useRef(0);
  const authEpochRef=useRef(0);
  const saveQueueRef=useRef(Promise.resolve());
  const [selectedProgramId,setSelectedProgramId]=useState('');
  const [school,setSchool]=useState('');
  const [query,setQuery]=useState('');
  const [onlyMatched,setOnlyMatched]=useState(false);
  const schools=useMemo(()=>Array.from(new Map([...entries.map(p=>({id:p.universityId,name:p.universityName,source:p.sourceUrl})),...officialPathwaySchools].map(p=>[p.id,p])).values()).sort((a,b)=>a.name.localeCompare(b.name,'vi')),[entries]);
  const visible=useMemo(()=>filterNationalPathways(entries,query,school,onlyMatched),[entries,query,school,onlyMatched]);
  const [university,setUniversity]=useState('');
  const [major,setMajor]=useState('');
  const [majorCode,setMajorCode]=useState('');
  const [teacherTraining,setTeacherTraining]=useState(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>{
    const unsubscribe=onAuthStateChanged(auth,user=>{
      const nextUid=user?.uid ?? '';
      if(nextUid!==ownerUidRef.current) clearAtlasAspirationDraft(ownerUidRef.current || undefined);
      ownerUidRef.current=nextUid;
      const epoch=++authEpochRef.current;
      revisionRef.current=0;
      setItems(nextUid?readAtlasAspirationDraft(nextUid):[]);
      if(!nextUid) {
        setStorageStatus('signed-out');
        setNotice('Đăng nhập để lưu và khôi phục bản nháp theo tài khoản.');
        return;
      }
      setStorageStatus('loading');
      void loadAtlasAspirationDraft(nextUid).then(result=>{
        if(epoch!==authEpochRef.current || auth.currentUser?.uid!==nextUid)return;
        revisionRef.current=result.revision;
        setItems(result.items);
        writeAtlasAspirationDraft(nextUid,result.items);
        setStorageStatus('ready');
        setNotice(result.items.length?'Đã khôi phục bản nháp từ tài khoản.':'Bản nháp mới đã sẵn sàng và sẽ được lưu theo tài khoản.');
      }).catch(error=>{
        if(epoch!==authEpochRef.current || auth.currentUser?.uid!==nextUid)return;
        setStorageStatus('error');
        setNotice(error instanceof Error
          ? `Không tải được bản nháp đã lưu: ${error.message} Bản nháp mới chỉ được giữ tạm trên phiên này; hãy xuất JSON.`
          : 'Không tải được bản nháp đã lưu. Hãy xuất JSON để tránh mất lựa chọn.');
      });
    });
    return unsubscribe;
  },[]);
  function commitItems(next:AspirationDraftChoice[]):boolean {
    const uid=auth.currentUser?.uid ?? '';
    if(!uid || uid!==ownerUidRef.current) {
      clearAtlasAspirationDraft(ownerUidRef.current || undefined);
      setItems([]);
      setNotice('Phiên đăng nhập đã thay đổi. Hãy tải lại ATLAS trước khi tiếp tục.');
      return false;
    }
    if(storageStatus==='loading') {
      setNotice('Đang tải bản nháp từ tài khoản. Vui lòng đợi đồng bộ xong rồi chỉnh sửa.');
      return false;
    }
    if(!writeAtlasAspirationDraft(uid,next)) {
      setNotice('Bản nháp không hợp lệ. Hãy xuất JSON và kiểm tra lại lựa chọn.');
      return false;
    }
    setItems(next);
    if(storageStatus==='error') {
      setNotice('Chưa đồng bộ được với tài khoản; thay đổi hiện chỉ được giữ tạm trong phiên này. Hãy xuất JSON.');
      return true;
    }
    const epoch=authEpochRef.current;
    setStorageStatus('saving');
    saveQueueRef.current=saveQueueRef.current.catch(()=>undefined).then(async()=>{
      if(epoch!==authEpochRef.current || auth.currentUser?.uid!==uid)return;
      const revision=await saveAtlasAspirationDraft(uid,next,revisionRef.current);
      if(epoch!==authEpochRef.current || auth.currentUser?.uid!==uid)return;
      revisionRef.current=revision;
      setStorageStatus('ready');
      setNotice('Đã lưu bản nháp vào tài khoản của bạn.');
    }).catch(error=>{
      if(epoch!==authEpochRef.current)return;
      setStorageStatus('error');
      setNotice(error instanceof DraftConflictError
        ? 'Bản nháp đã được thay đổi ở nơi khác. Hãy tải lại trang để lấy bản mới nhất; nội dung hiện tại vẫn có thể xuất JSON.'
        : 'Không đồng bộ được bản nháp với tài khoản. Nội dung hiện tại vẫn ở phiên này; hãy xuất JSON.');
    });
    return true;
  }
  const review=useMemo(()=>reviewAspirationDraft(items),[items]);
  const selected=visible.find(item=>item.id===selectedProgramId);
  function add(choice:AspirationDraftChoice|null) {
    if(storageStatus==='loading' || storageStatus==='signed-out') {setNotice('Đăng nhập và đợi bản nháp tải xong trước khi thêm nguyện vọng.');return;}
    const change=addDraftChoice(items,choice);
    if(change.error){setNotice(change.error);return;}
    if(commitItems(change.items) && storageStatus!=='error') setNotice('Đã thêm vào bản nháp; đang đồng bộ với tài khoản. Thứ tự giữ theo lựa chọn của bạn.');
  }
  function exportJson() {
    const blob=new Blob([JSON.stringify(makeAspirationDraftExport(items),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='cla-nguyen-vong-nhap-2026.json';
    document.body.appendChild(a);a.click();a.remove();
    URL.revokeObjectURL(url);
    setNotice('Đã xuất bản nháp JSON trên thiết bị. Không gửi dữ liệu cho trường hoặc Bộ GD&ĐT.');
  }
  async function importJson(file:File|undefined) {
    if(!file)return;
    if(storageStatus==='loading' || storageStatus==='signed-out') {setNotice('Đăng nhập và đợi bản nháp tải xong trước khi nhập tệp.');return;}
    if(file.size>100_000){setNotice('Tệp vượt giới hạn 100 KB.');return;}
    try {
      const payload=JSON.parse(await file.text()) as unknown;
      const restored=importAspirationDraftExport(payload);
      if(restored.error){setNotice(restored.error);return;}
      if(commitItems(restored.items) && storageStatus!=='error') setNotice('Đã khôi phục thứ tự; đang đồng bộ với tài khoản. Mọi chương trình nhập từ tệp được đánh dấu CHƯA XÁC MINH, dù trước đây có nguồn.');
    } catch {setNotice('Không đọc được tệp JSON hợp lệ.');}
  }
  return <section className="atlas-aspiration-editor" id="atlas-nguyen-vong-nhap" aria-labelledby="atlas-aspiration-draft-title">
    <div className="atlas-aspiration-editor-head">
      <div><span>ATLAS · HỌC SINH TỰ CHỌN</span><h3 id="atlas-aspiration-draft-title">Sổ tay nguyện vọng nháp 2026</h3>
        <p>Chọn ngành thực sự muốn học, đổi thứ tự theo <strong>mức yêu thích của bạn</strong>, không theo điểm số hoặc thuật toán. Khi kết nối thành công, bản nháp được lưu theo tài khoản và có thể khôi phục sau khi đăng nhập lại; <strong>không phải hồ sơ đăng ký chính thức</strong>.</p>
        <p className="atlas-aspiration-editor-status" role="status">{storageStatus==='loading'?'Đang tải bản nháp từ tài khoản…':storageStatus==='saving'?'Đang lưu thay đổi lên tài khoản…':storageStatus==='ready'?'Đã đồng bộ bản nháp với tài khoản.':storageStatus==='error'?'Chưa đồng bộ được. Bản nháp hiện tại chỉ còn ở phiên này; hãy xuất JSON.':'Đăng nhập để lưu và khôi phục bản nháp theo tài khoản.'}</p></div>
      <strong>{items.length}/{ADMISSION_POLICY_2026.maxAspirations} NV</strong>
    </div>
    <div className="atlas-aspiration-editor-inputs">
      <div className="atlas-aspiration-editor-add">
        <label htmlFor="atlas-aspiration-school">Chọn trường từ tất cả nguồn Atlas</label>
        <select id="atlas-aspiration-school" value={school} onChange={e=>{setSchool(e.target.value);setSelectedProgramId('');}}>
          <option value="">Tất cả trường</option>
          {schools.map(s=><option key={s.id} value={s.id}>{s.name} ({entries.filter(p=>p.universityId===s.id).length})</option>)}
        </select>
        <label htmlFor="atlas-aspiration-search">Tìm ngành, mã ngành hoặc tên trường</label>
        <input id="atlas-aspiration-search" value={query} onChange={e=>{setQuery(e.target.value);setSelectedProgramId('');}} placeholder="VD: CNTT, 7480201, Cần Thơ…"/>
        <label className="atlas-aspiration-editor-check"><input type="checkbox" checked={onlyMatched} onChange={e=>{setOnlyMatched(e.target.checked);setSelectedProgramId('');}}/> Chỉ hiển thị ngành khớp cặp môn đang xem</label>
        <label htmlFor="atlas-aspiration-program">Chọn chương trình có nguồn · {visible.length}/{entries.length}</label>
        <select id="atlas-aspiration-program" value={selected?.id??''} onChange={e=>setSelectedProgramId(e.target.value)}>
          <option value="">— Chọn trường/ngành —</option>
          {visible.map(item=><option key={item.id} value={item.id}>{item.universityName} · {item.majorName} ({item.majorCode}, {item.campus}) · {pathwayStatusLabel(item.status)}</option>)}
        </select>
        {school && !entries.some(p=>p.universityId===school) && <p>Trường này có cổng nguồn nhưng chưa có bản ghi cấp ngành trong kho. <a href={schools.find(s=>s.id===school)?.source} target="_blank" rel="noopener noreferrer">Tra cứu đề án chính thức</a> rồi thêm thủ công nếu cần.</p>}
        {selected && <p>{pathwayStatusLabel(selected.status)} · {selected.matches.map(m=>m.code).join(', ')||'Chưa có tổ hợp khớp'} · <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer">Xem nguồn</a></p>}
        <button type="button" disabled={!selected || items.length>=15 || storageStatus==='loading' || storageStatus==='signed-out'} onClick={()=>{
          if(selected) add(createNationalDraftChoice(selected.id,entries));
        }}>Thêm ngành từ nguồn tuyển sinh</button>
      </div>
      <form className="atlas-aspiration-editor-add" onSubmit={e=>{
        e.preventDefault();const choice=createManualDraftChoice(university,major,majorCode,teacherTraining);
        const result=addDraftChoice(items,choice);
        if(result.error){setNotice(result.error);return;}
        commitItems(result.items);setNotice('Đã thêm chương trình tự khai báo (chưa xác minh nguồn).');
        setUniversity('');setMajor('');setMajorCode('');setTeacherTraining(false);
      }}>
        <label htmlFor="atlas-draft-university">Hoặc thêm trường/ngành bạn tự tìm được (chưa xác minh)</label>
        <input id="atlas-draft-university" value={university} onChange={e=>setUniversity(e.target.value)} placeholder="Tên trường" required maxLength={120}/>
        <div className="atlas-aspiration-editor-row"><input value={major} onChange={e=>setMajor(e.target.value)} placeholder="Tên ngành" aria-label="Tên ngành" required maxLength={120}/>
          <input value={majorCode} onChange={e=>setMajorCode(e.target.value)} placeholder="Mã ngành" aria-label="Mã ngành" required maxLength={30}/></div>
        <label className="atlas-aspiration-editor-check"><input type="checkbox" checked={teacherTraining} onChange={e=>setTeacherTraining(e.target.checked)}/> Chương trình đào tạo giáo viên/sư phạm</label>
        <button type="submit" disabled={items.length>=15||storageStatus==='loading'||storageStatus==='signed-out'}>Thêm vào bản nháp</button>
      </form>
    </div>
    {notice && <p role="status" className="atlas-aspiration-editor-notice">{notice}</p>}
    {items.length ? <ol className="atlas-aspiration-editor-list" aria-label="Danh sách nguyện vọng nháp theo ưu tiên học sinh">
      {items.map((item,index)=><li key={item.id}>
        <div className="atlas-aspiration-editor-index">NV{index+1}</div>
        <div className="atlas-aspiration-editor-entry"><strong>{item.majorName}</strong><span>{item.universityName} · {item.majorCode}</span>
          <small>{item.origin==='national_source_2026'?`Có nguồn 2026 · ${item.sourceKind==='cutoff'?'bản ghi điểm chuẩn':item.sourceKind==='scheme'?'danh mục tuyển sinh':'nguồn đã duyệt'} · khi thêm: ${pathwayStatusLabel(item.matchStatus??'NO_PAIR')} (chưa kiểm tra hồ sơ)`:item.origin==='ptit_bvh_source_2026'?'Có nguồn tuyển sinh 2026 (chưa kiểm tra hồ sơ)':'Học sinh tự khai báo · chưa xác minh'}
            {item.teacherTraining?' · Đào tạo giáo viên':''}</small>
          {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Xem nguồn trường</a>}</div>
        <div className="atlas-aspiration-editor-controls">
          <button type="button" disabled={index===0 || storageStatus==='loading' || storageStatus==='signed-out'} onClick={()=>commitItems(moveDraftChoice(items,item.id,-1))} aria-label={`Đưa NV${index+1} lên trên`}>↑</button>
          <button type="button" disabled={index===items.length-1 || storageStatus==='loading' || storageStatus==='signed-out'} onClick={()=>commitItems(moveDraftChoice(items,item.id,1))} aria-label={`Đưa NV${index+1} xuống dưới`}>↓</button>
          <button type="button" onClick={()=>{
            const uid = auth.currentUser?.uid;
            if (!uid || !stageAdmissionGoal(uid, item)) { setNotice('Chưa thể chuyển mục tiêu. Hãy đăng nhập lại.'); return; }
            if (!window.confirm('Chuyển mục tiêu sang PRONOIA? Bản nháp vẫn được lưu theo tài khoản; thao tác này không gửi đăng ký đến trường hoặc Bộ GD&ĐT.')) { clearAdmissionGoal(); return; }
            studentDecisionLedger.observe(uid,"sources",sourceRevision);
            studentDecisionLedger.observe(uid,"goal",JSON.stringify(item));
            if (!pinDecisionHandoff(uid,"goal")) { clearAdmissionGoal(); setNotice("Chưa xác minh được phiên bản hồ sơ. Hãy đợi đồng bộ và thử lại."); return; }
            navigateTo('/pronoia/inputs');
            if (window.location.pathname !== '/pronoia/inputs') clearAdmissionGoal();
          }}>Lập chiến lược cho NV này</button>
          <button type="button" disabled={storageStatus==='loading'||storageStatus==='signed-out'} onClick={()=>commitItems(removeDraftChoice(items,item.id))} aria-label={`Xóa NV${index+1}`}>Xóa</button>
        </div>
      </li>)}
    </ol> : <p className="atlas-aspiration-editor-empty">Chưa có nguyện vọng nào. Danh sách sẽ giữ đúng thứ tự bạn thêm hoặc chủ động điều chỉnh.</p>}
    <div className="atlas-aspiration-editor-review">
      {review.blocking.map(msg=><p role="alert" key={msg}><strong>Cảnh báo điều kiện:</strong> {msg} Hệ thống không tự đổi chỗ hoặc xóa nguyện vọng này.</p>)}
      {review.cautions.slice(0,5).map(msg=><p key={msg}>{msg}</p>)}
      {review.cautions.length>5 && <p>Còn {review.cautions.length-5} lưu ý về nguồn chưa xác minh.</p>}
    </div>
    <div className="atlas-aspiration-editor-actions"><button type="button" disabled={!items.length} onClick={exportJson}>Xuất bản nháp JSON (không có điểm)</button>
      <label className="atlas-aspiration-editor-import">Nhập lại bản nháp đã xuất <input type="file" accept=".json,application/json" aria-label="Nhập bản nháp nguyện vọng JSON" disabled={storageStatus==='loading'||storageStatus==='signed-out'} onChange={e=>{void importJson(e.target.files?.[0]);e.target.value='';}} /></label>
      <button type="button" disabled={!items.length||storageStatus==='loading'||storageStatus==='signed-out'} onClick={()=>{if(window.confirm('Xóa toàn bộ danh sách nguyện vọng nháp trên tài khoản này?')){if(commitItems([]) && storageStatus!=='error')setNotice('Đã yêu cầu xóa; đang đồng bộ với tài khoản.');}}}>Xóa bản nháp</button></div>
    <p className="atlas-aspiration-editor-foot">Bản nháp 2026 chỉ là tài liệu tham khảo lịch sử, không thay thế đề án tuyển sinh của kỳ tiếp theo và không phải hồ sơ đăng ký chính thức. Khi Firestore đồng bộ thành công, bản nháp được lưu theo UID, có kiểm soát phiên bản và không chia sẻ giữa các tài khoản. Nếu mất kết nối hoặc xảy ra xung đột đồng bộ, hãy xuất JSON để giữ lại thay đổi. Luôn xác minh đề án, cơ sở, năm, phương thức và điều kiện của từng trường trước khi đăng ký trên hệ thống chính thức.</p>
  </section>;
}
