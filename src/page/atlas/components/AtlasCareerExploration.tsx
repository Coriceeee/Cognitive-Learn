import { MetricBar } from '../../../components/common/charts/AnalyticCharts';
import { useEffect, useRef, useState } from 'react';
import { exploreCareer, careerSubjectLabels, type InterestRatings, type CareerConditionAnswers, type CareerConditionAnswer, type CareerExplorationProfile } from '../../../lib/careerExploration';
import { loadCareerExplorationProfile, saveCareerExplorationProfile, watchCareerExplorationProfile } from '../../../lib/careerExplorationRepository';
import type { InterestDomainId, SchoolEvidence } from '../../../lib/atlasPersonalMatching';
type Props={uid:string;evidence:SchoolEvidence|null;onExplore:(domain:InterestDomainId)=>void};
type StorageStatus='loading'|'syncing'|'empty'|'ready'|'error';
export default function AtlasCareerExploration({uid,evidence,onExplore}:Props){
 const [ratings,setRatings]=useState<InterestRatings>({}),[conditionAnswers,setConditionAnswers]=useState<CareerConditionAnswers>({});
 const [combine,setCombine]=useState(false),[weight,setWeight]=useState(50),[storageStatus,setStorageStatus]=useState<StorageStatus>('loading');
 const revisionRef=useRef(0),generation=useRef(0),dirtyRef=useRef(false);
 const [dirty,setDirty]=useState(false),[remoteChanged,setRemoteChanged]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 function markDirty(){dirtyRef.current=true;setDirty(true);setNotice('');}
 function applyProfile(profile:CareerExplorationProfile,nextRevision:number,status:'empty'|'ready'){
  setRatings({...profile.ratings});setConditionAnswers({...profile.conditionAnswers});setCombine(profile.combineWithAcademic);setWeight(profile.interestWeight);
  revisionRef.current=nextRevision;dirtyRef.current=false;setDirty(false);setRemoteChanged(false);setStorageStatus(status);setError('');
 }
 useEffect(()=>{
  const current=++generation.current;dirtyRef.current=false;setDirty(false);setRemoteChanged(false);setStorageStatus('loading');setError('');setNotice('');
  const stop=watchCareerExplorationProfile(uid,state=>{
   if(current!==generation.current)return;
   if(state.status==='syncing'){if(!dirtyRef.current)setStorageStatus('syncing');return;}
   if(state.status==='error'){setError(state.message);if(!dirtyRef.current)setStorageStatus('error');return;}
   if(dirtyRef.current){if(state.revision!==revisionRef.current)setRemoteChanged(true);return;}
   applyProfile(state.profile,state.revision,state.status);
  });
  return ()=>{generation.current++;stop();};
 },[uid]);
 async function save(){
  if(saving||!uid||!['empty','ready'].includes(storageStatus))return;
  const current=generation.current;setSaving(true);setError('');setNotice('');
  const profile:CareerExplorationProfile={ratings:{...ratings},conditionAnswers:{...conditionAnswers},combineWithAcademic:combine,interestWeight:weight};
  try{const nextRevision=await saveCareerExplorationProfile(uid,profile,revisionRef.current);if(current!==generation.current)return;
   revisionRef.current=nextRevision;dirtyRef.current=false;setDirty(false);setRemoteChanged(false);setStorageStatus('ready');
   setNotice('Đã lưu đánh giá sở thích và điều kiện hướng nghiệp vào Firestore theo tài khoản của bạn.');
  }catch(reason){if(current===generation.current){const message=reason instanceof Error?reason.message:'Không lưu được đánh giá hướng nghiệp.';setError(message);if(message.includes('thiết bị khác'))setRemoteChanged(true);}}
  finally{if(current===generation.current)setSaving(false);}
 }
 async function reloadLatest(){
  if(!uid)return;const current=generation.current;setStorageStatus('loading');setError('');setNotice('');
  try{const loaded=await loadCareerExplorationProfile(uid);if(current!==generation.current)return;
   if(loaded.status==='unavailable'){setStorageStatus('error');setError('Chưa có quyền đọc hồ sơ hướng nghiệp từ Firestore.');return;}
   applyProfile(loaded.profile,loaded.revision,loaded.status);
  }catch(reason){if(current===generation.current){setStorageStatus('error');setError(reason instanceof Error?reason.message:'Không tải được dữ liệu hướng nghiệp mới nhất.');}}
 }
 function updateRating(domain:InterestDomainId,value:string){setRatings(previous=>{const next={...previous};if(value==='')delete next[domain];else next[domain]=Number(value);return next;});markDirty();}
 function updateCondition(domain:InterestDomainId,slot:'first'|'second',value:string){
  setConditionAnswers(previous=>{const next:CareerConditionAnswers={...previous},pair={...(next[domain]??{})};
   if(value==='')delete pair[slot];else pair[slot]=value as CareerConditionAnswer;
   if(Object.keys(pair).length)next[domain]=pair;else delete next[domain];return next;});markDirty();
 }
 const result=exploreCareer(ratings,evidence,combine?weight:null);
 const statusText=storageStatus==='ready'?'Đã tải đánh giá đã lưu từ Firestore.':storageStatus==='empty'?'Chưa có đánh giá hướng nghiệp được lưu. Bạn có thể bắt đầu ngay.':storageStatus==='error'?'Không thể xác minh dữ liệu đã lưu; không có bản lưu cục bộ thay thế.':storageStatus==='syncing'?'Đang chờ Firestore xác nhận dữ liệu…':'Đang tải hồ sơ hướng nghiệp…';
 return <details className="cla-major-card" id="atlas-career-exploration">
  <summary>Khám phá nhóm nghề theo sở thích và môn học</summary>
  <p>Bạn tự đánh giá mức yêu thích (0–4) ở chín nhóm hoạt động. Nếu chủ động bật ORIGO, hệ thống chỉ đối chiếu điểm môn học trong cùng học kỳ. Kết quả giúp mở rộng hướng khám phá; không phải trắc nghiệm tâm lý, chẩn đoán năng lực hay kết luận nghề phù hợp.</p>
  <p>{evidence?'Nguồn học tập: '+evidence.termLabel+' · '+(evidence.source==='legacy'?'hồ sơ cũ đã đối soát':'ORIGO'):'Chưa bật dữ liệu ORIGO; vẫn có thể khám phá sở thích.'}</p>
  <p role="status">{statusText}</p>{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  {dirty&&<p role="status">Bạn có thay đổi chưa lưu. Hãy lưu để đồng bộ trên các thiết bị.</p>}
  {remoteChanged&&<div role="alert"><p>Hồ sơ vừa thay đổi trên thiết bị khác. Bản đang chỉnh vẫn được giữ và sẽ không ghi đè âm thầm.</p><button type="button" onClick={()=>void reloadLatest()}>Tải bản mới nhất</button></div>}
  <label><input type="checkbox" checked={combine} onChange={e=>{setCombine(e.target.checked);markDirty();}}/> Hiển thị chỉ số ưu tiên do tôi chọn (không phải Career Fit đã kiểm định)</label>
  {combine&&<><label>Trọng số sở thích: {weight}% · học lực: {100-weight}%<input type="range" min="0" max="100" step="5" value={weight} onChange={e=>{setWeight(Number(e.target.value));markDirty();}}/></label><p role="status">{result.comparableCount}/9 nhóm đủ cả hai chiều; không xếp hạng các nhóm thiếu dữ liệu.</p>{result.comparableCount>=2&&<p>Ưu tiên cao nhất theo trọng số đã chọn, chỉ trong các nhóm đủ dữ liệu: {result.rows.filter(r=>result.highestPreferenceIds.includes(r.id)).map(r=>r.label).join('; ')}. Đây không phải kết luận nghề phù hợp nhất.</p>}</>}
  <div className="cla-viz-legend"><span className="is-blue">Sở thích</span><span className="is-teal">Học lực tham khảo</span>{combine&&<span className="is-violet">Ưu tiên tự chọn</span>} · thang 100</div>
  <div className="cla-viz-rows">{result.rows.map(r=><div className="cla-viz-row" key={r.id}>
   <div><h3>{r.label}</h3><label>Mức yêu thích<select value={ratings[r.id]===undefined?'':String(ratings[r.id])} onChange={e=>updateRating(r.id,e.target.value)}><option value="">Chưa chọn</option>{[0,1,2,3,4].map(i=><option value={i} key={i}>{i} — {['Không thích','Ít thích','Trung lập','Khá thích','Rất thích'][i]}</option>)}</select></label></div>
   <div className="cla-viz-pair"><MetricBar label={r.label+' · Sở thích'} value={r.interest} max={100} missing="Chưa đánh giá"/><MetricBar label={r.label+' · Học lực'} value={r.academic} max={100} tone="teal" missing="Chưa đủ / không áp dụng"/>{combine&&<MetricBar label={r.label+' · Ưu tiên'} value={r.preferenceIndex} max={100} tone="violet" missing="Không tính"/>}</div>
   <details><summary>Chi tiết môn học và trải nghiệm</summary><p>{r.interestExplanation}</p><p>{r.academicExplanation}</p>
    {r.subjects.length>0?<p>{r.subjects.map(s=>careerSubjectLabels[s.code]+': '+(s.score===null?'chưa có':s.score.toFixed(1))).join(' · ')}</p>:<p>Nhóm này quá rộng để gắn với một bộ môn học cố định.</p>}
    {combine&&<p>Chỉ số ưu tiên: {r.preferenceIndex===null?'Không tính':r.preferenceIndex+'/100 (sở thích '+r.interestContribution+' + học lực '+r.academicContribution+', làm tròn)'}</p>}
    <p><strong>Nhóm nghề có thể khám phá:</strong> {r.careerAreas.join(' · ')}</p><p><strong>Kỹ năng nên thử:</strong> {r.skillsToExplore.join(' · ')}</p>
    <div><strong>Điều kiện cá nhân cần tự đối chiếu:</strong>{r.conditionChecks.map((question,i)=>{const slot=i===0?'first':'second',answer=conditionAnswers[r.id]?.[slot]??'';return <label key={slot}>{question}<select value={answer} onChange={e=>updateCondition(r.id,slot,e.target.value)}><option value="">Chưa tự đối chiếu</option><option value="YES">Có</option><option value="NO">Không</option><option value="UNSURE">Chưa chắc</option></select></label>;})}</div>
    <small>Trải nghiệm gợi ý: {r.action}</small><p><button type="button" className="cla-study-jump" onClick={()=>onExplore(r.id)}>Tìm ngành liên quan trong Atlas</button></p>
   </details>
  </div>)}</div>
  <button type="button" className="cla-study-jump" disabled={saving||!['empty','ready'].includes(storageStatus)||!dirty} onClick={()=>void save()}>{saving?'Đang lưu…':'Lưu đánh giá hướng nghiệp'}</button>
  <p className="cla-source-caution">{result.version} · {result.limitations.join(' ')} Các đánh giá sở thích và điều kiện chỉ được lưu sau khi bạn chọn Lưu; điểm học tập vẫn là bằng chứng riêng, không được gửi sang Gemini.</p>
 </details>;
}
