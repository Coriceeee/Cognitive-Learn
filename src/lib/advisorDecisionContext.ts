/** P3: browser-local, opt-in decision context. Not a security boundary or live admission verification. */
import { studentDecisionLedger, type DecisionSnapshot, type DecisionInput } from './studentDecisionSnapshot.ts';
import { EXAM_SUBJECT_LABELS, type ExamProjectionSnapshot } from './examProjectionHandoff.ts';
import { EXAM_PROJECTION_VERSION } from './examProjection.ts';
import { type AdmissionGoal } from './admissionGoalHandoff.ts';
import { optimizeGoalGap, type GapSubject } from './goalGapOptimizer.ts';
import type { SubjectCode } from './admissionTypes.ts';
export type AdvisorDecisionData = {kind:'projection';value:ExamProjectionSnapshot}|{kind:'goal';value:AdmissionGoal}|{kind:'gap';subjects:GapSubject[];target:number};
export type AdvisorDecisionKind = AdvisorDecisionData['kind'];
const deps:Record<AdvisorDecisionKind,readonly DecisionInput[]>={projection:['profile','transcript','projection'],goal:['profile','transcript','goal','sources'],gap:['profile','transcript']};
const route:Record<AdvisorDecisionKind,string>={projection:'/atlas/subjects',goal:'/pronoia/inputs',gap:'/pronoia/inputs'};
const TTL=5*60_000;
export type AdvisorDecisionRecord={data:AdvisorDecisionData;pin:DecisionSnapshot;createdAt:number};
export function captureAdvisorDecision(uid:string,data:AdvisorDecisionData,now=Date.now()):AdvisorDecisionRecord|null {
  if(!Number.isFinite(now)) return null;
  const pin=studentDecisionLedger.capture(uid,data.kind==='projection'?'Lumen':data.kind==='goal'?'Atlas':'Orion',deps[data.kind]);
  if(!pin)return null;
  return {data:JSON.parse(JSON.stringify(data)) as AdvisorDecisionData,pin,createdAt:now};
}
export function createAdvisorDecisionStore(check=studentDecisionLedger.check) {
  const entries=new Map<AdvisorDecisionKind,AdvisorDecisionRecord>();
  function register(record:AdvisorDecisionRecord) {
    const copy=JSON.parse(JSON.stringify(record)) as AdvisorDecisionRecord;
    const kind=copy.data.kind;entries.set(kind,copy);
    return ()=>{if(entries.get(kind)===copy)entries.delete(kind);};
  }
  function read(uid:string,kind:AdvisorDecisionKind,path:string,now=Date.now()):AdvisorDecisionData|null {
    const r=entries.get(kind);
    if(!r||!uid||r.pin.owner!==uid||path!==route[kind]||!Number.isFinite(now)||now<r.createdAt||now-r.createdAt>=TTL||check(uid,r.pin,deps[kind])!=='CURRENT')return null;
    return JSON.parse(JSON.stringify(r.data)) as AdvisorDecisionData;
  }
  return {register,read,clear:()=>entries.clear()};
}
export const advisorDecisionStore=createAdvisorDecisionStore();
const norm=(v:string)=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
export type AdvisorLocalIntent=AdvisorDecisionKind|'personal';
export function advisorLocalIntent(message:string):AdvisorLocalIntent|null {
  const q=norm(message);
  if(/khoang cach|con thieu bao nhieu diem|phan bo diem|muc tieu tung mon|thieu may diem/.test(q))return 'gap';
  if(/(diem|kich ban|du bao).*(cua (toi|em|minh)|da chuyen|tu lumen|dang dung)|diem (toi|em|minh) (du bao|du kien)/.test(q))return 'projection';
  if(/(nguyen vong|muc tieu|nganh|truong).*(cua (toi|em|minh)|da chon|da xac nhan)/.test(q))return 'goal';
  if(/(phu hop|co hoi|xac suat|kha nang|nen chon|nen hoc|co dau|co do).*(voi (toi|em|minh)|cua (toi|em|minh))|dua (vao|tren) (ho so|diem|hoc ba)|ho so (cua )?(toi|em|minh)|diem (cua )?(toi|em|minh)|\b(toi|em|minh) co (dau|do)\b/.test(q))return 'personal';
  return null;
}
export type AdvisorLocalAnswer={answer:string;destination?:'/atlas/subjects'|'/atlas/vietnam'|'/pronoia/inputs'|'/origo/profile'|'/origo/transcript';linkLabel?:string};
const missing:Record<AdvisorLocalIntent,AdvisorLocalAnswer>={
  projection:{answer:'Chưa có kịch bản NOESIS đã xác nhận còn hiệu lực trong màn hình Atlas hiện tại. Chuyển kịch bản từ NOESIS và bấm “Dùng kịch bản NOESIS” để kiểm tra lại. CLA không suy ra điểm từ hồ sơ thiếu.',destination:'/atlas/subjects',linkLabel:'Mở công cụ điểm thi'},
  goal:{answer:'Chưa có nguyện vọng Atlas đã xác nhận còn hiệu lực trong PRONOIA hiện tại. Chọn nguyện vọng tại Atlas và bấm “Dùng mục tiêu này” ở PRONOIA. Lựa chọn không phải xác nhận đủ điều kiện xét tuyển.',destination:'/pronoia/inputs',linkLabel:'Mở mục tiêu PRONOIA'},
  gap:{answer:'Chưa có phân bổ điểm mục tiêu đã xác nhận còn hiệu lực. Tại PRONOIA, chọn đủ ba môn, nhập tổng điểm tự đặt rồi bấm “Dùng phân bổ này”. Không dùng điểm chuẩn chưa xác minh làm mục tiêu tự động.',destination:'/pronoia/inputs',linkLabel:'Mở phân bổ điểm'},
  personal:{answer:'CLA chưa có đủ bằng chứng để kết luận ngành/trường phù hợp hay khả năng đỗ cá nhân. Hãy đối chiếu tổ hợp, phương thức, năm, điều kiện và điểm trên Atlas; chọn nguyện vọng theo ưu tiên thực sự của bạn. Có thể hỏi về kịch bản điểm đã chuyển hoặc khoảng cách điểm trong PRONOIA.',destination:'/atlas/subjects',linkLabel:'Đối chiếu tổ hợp'},
};
const label=(key:string)=>Object.prototype.hasOwnProperty.call(EXAM_SUBJECT_LABELS,key)?EXAM_SUBJECT_LABELS[key as SubjectCode]:null;
export function answerLocalDecision(intent:AdvisorLocalIntent,uid:string,path:string,now=Date.now(),store=advisorDecisionStore):AdvisorLocalAnswer {
  if(intent==='personal')return missing.personal;
  const data=store.read(uid,intent,path,now);
  if(!data)return missing[intent];
  if(data.kind==='projection'&&data.value.version===EXAM_PROJECTION_VERSION){
    const rows=Object.entries(data.value.scores).filter(([k,v])=>label(k)&&typeof v==='string'&&v.trim()&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=10).map(([k,v])=>`${label(k)} ${v}`);
    if(rows.length)return {answer:`Kịch bản bạn đã xác nhận từ NOESIS: ${rows.join(' · ')}. Nguồn: trung bình hai bài thi thử (${EXAM_PROJECTION_VERSION}). Chỉ là kịch bản tham khảo tại thời điểm hỏi, không phải điểm chính thức, dự báo ML đã kiểm định hay xác suất đỗ. Môn thiếu không được tính.`,destination:'/atlas/subjects',linkLabel:'Đối chiếu tổ hợp'};
  }
  if(data.kind==='goal')return {answer:`Nguyện vọng bạn đã xác nhận: ${data.value.majorName} — ${data.value.universityName} (${data.value.majorCode}, ${data.value.year}). Đây là lựa chọn của bạn tại thời điểm hỏi, không phải kết luận đủ điều kiện hay xác nhận nguồn tuyển sinh hiện hành. Kiểm tra phương thức và điều kiện chính thức trước khi chốt điểm mục tiêu.`,destination:'/pronoia/inputs',linkLabel:'Xem mục tiêu học tập'};
  if(data.kind==='gap'){
    const result=optimizeGoalGap(data.subjects,data.target);
    if((result.status==='READY'||result.status==='ALREADY_MET')&&data.subjects.every(s=>label(s.subject)))return {answer:`Tổng hiện tại: ${result.currentTotal}/30. Tổng mục tiêu bạn tự đặt: ${data.target}/30. Còn thiếu ${result.gap} điểm. Mục tiêu từng môn: ${data.subjects.map(s=>`${label(s.subject)} ${result.targets[s.subject]}`).join(' · ')}. Đây là phân bổ số học tại thời điểm hỏi (${result.version}), không cộng ưu tiên, không phải dự báo tăng điểm hay điểm chuẩn.`,destination:'/pronoia/inputs',linkLabel:'Xem phân bổ'};
  }
  return missing[intent];
}
/** Do not reuse local personalized turns as remote conversation context. */

import type { TranscriptView } from '../page/seed/services/transcriptData';
import type { StudentProfile } from '../page/seed/types';
import type { CognitiveResult } from '../engines/cognitive/cognitiveEngine';
import type { DynamicStudentState } from './dynamicStudentState';
import type { TemporalStudentReport } from './temporalStudentIntelligence';
import { careerSubjectLabels, careerActivityOptions, careerSkillOptions, careerValueOptions, careerWorkPreferenceOptions, exploreCareer, type CareerConditionAnswer, type CareerExplorationProfile } from './careerExploration.ts';
import { matchNationalPrograms, interestDomains, type InterestDomainId, type SchoolEvidence } from './atlasPersonalMatching.ts';
import { officialAdmissionRegistryMeta } from '../data/officialAdmissionSources.ts';


export function isFocusLearningAdviceRequest(message: string): boolean {
  const q = norm(message);
  return /(mon nay|mon yeu nhat|mon dau tien|mon uu tien).{0,55}(tap trung|danh them thoi gian|tang thoi gian|uu tien hon|hoc ky hon)|(tap trung hon|danh them thoi gian|tang thoi gian).{0,55}(mon nay|mon yeu nhat|mon dau tien|mon uu tien)/.test(q);
}

/** Parse an explicit daily study-time increase; vague requests do not get an invented duration. */
export function additionalDailyStudyHours(message: string): number | null {
  const q = norm(message);
  const patterns = [
    /(?:tang(?: them)?|them|bo sung|danh them)\s+(\d+(?:[.,]\d+)?)\s*(?:tieng|gio)(?:\s+hoc)?\s*(?:moi ngay|hang ngay|\/ngay)\b/,
    /(?:moi ngay|hang ngay)\s+(?:tang(?: them)?|hoc them|them)\s+(\d+(?:[.,]\d+)?)\s*(?:tieng|gio)\b/,
  ];
  for (const pattern of patterns) {
    const match = q.match(pattern);
    if (!match) continue;
    const value = Number(match[1].replace(',', '.'));
    return Number.isFinite(value) && value > 0 && value <= 12 ? value : null;
  }
  return null;
}

export function isPersonalLearningAdviceQuestion(message: string): boolean {
  const q = norm(message);
  if (additionalDailyStudyHours(message) !== null || isFocusLearningAdviceRequest(message)) return true;
  if (/\b(nganh|truong|tuyen sinh|nguyen vong|xet tuyen|diem chuan|hoc bong|du hoc|ma nganh)\b/.test(q)) return false;

  // Natural-language self-reflection and improvement questions use verified Seed context.
  const personalReflection = /\b(cai thien|diem manh|diem yeu|uu diem|tien bo|thay doi|danh gia|nhan xet|hoc tot hon|tot hon|hieu qua hon|can phat trien|can lam gi|nen lam gi|nen thay doi|kho khan|tinh hinh hoc tap|ket qua hoc tap|nang luc hoc|kha nang hoc|lo hong|tap trung|uu tien|mon nao|mon yeu nhat|diem mon nao|lap ke hoach|ke hoach hoc tap|lich hoc|thoi khoa bieu|phan bo thoi gian|on tap|hoc bao nhieu|lo trinh hoc)\b/.test(q);
  const personalReference = /\b(em|minh|toi|ban than|cua em|cua minh|cua toi|hoc tap cua|ho so cua)\b/.test(q);
  const learningContext = /\b(hoc|hoc tap|diem|mon|bang diem|hoc ba|bai tap|thi thu|kiem tra|thoi quen|chien luoc|muc tieu|nang luc|tien do|phuong phap|ky thuat hoc|active recall|pomodoro|spaced repetition|feynman)\b/.test(q);
  return personalReflection || (personalReference && learningContext && /\b(nen|can|lam sao|the nao|gi|tai sao|vi sao|co nen|co the)\b/.test(q));
}

type LearningTranscriptState = {
  data: TranscriptView | null;
  status: 'loading'|'syncing'|'signed-out'|'empty'|'ready'|'error';
  source: 'student_transcripts'|'legacy'|null;
  userId: string|null;
};

type PersonalLearningContext = {
  transcript?: LearningTranscriptState | null;
  profile?: StudentProfile;
  cognitive?: CognitiveResult;
  dynamicState?: DynamicStudentState | null;
  temporalReport?: TemporalStudentReport | null;
  hasProfile?: boolean;
  loading?: boolean;
  syncing?: boolean;
  isAdminPreview?: boolean;
  careerExploration?: CareerExplorationProfile;
  careerExplorationStatus?: 'ready'|'empty'|'unavailable';
};

const gradeLabel = (grade: string) => grade === 'grade10' ? 'Lớp 10' : grade === 'grade11' ? 'Lớp 11' : 'Lớp 12';
const semesterLabel = (semester: string) => semester === 'semester1' ? 'Học kỳ I' : 'Học kỳ II';
const finiteIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const hourLabel = (value: number) => (Math.round(value * 10) / 10).toFixed(1) + ' giờ';
const observedCognitive = (result: CognitiveResult | undefined, code: 'SCI'|'CSL'|'GVI'|'FRI'): number | null => {
  if (result?.scoreAvailable !== true || result.missingDimensions?.includes(code)) return null;
  const dimension = result.dimensions?.find(item => item.code === code);
  const value = result[code];
  return dimension?.available === true && finiteIn(value, 0, 100) ? value : null;
};


const careerDomainRules: Array<{id:InterestDomainId;pattern:RegExp}> = [
  {id:'technology',pattern:/\b(cong nghe thong tin|cntt|lap trinh|phan mem|khoa hoc may tinh|tri tue nhan tao|khoa hoc du lieu|an toan thong tin|\bit\b)/},
  {id:'engineering',pattern:/\b(ky thuat|co khi|dien tu|tu dong hoa|robot|co dien tu|xay dung)\b/},
  {id:'health',pattern:/\b(y khoa|duoc hoc|dieu duong|rang ham mat|y hoc|suc khoe|cong nghe sinh hoc|dinh duong)\b/},
  {id:'business',pattern:/\b(kinh doanh|quan tri|marketing|tai chinh|ke toan|kiem toan|logistics|kinh te)\b/},
  {id:'humanities',pattern:/\b(ngon ngu|bao chi|truyen thong|tam ly|quan he quoc te|xa hoi hoc|van hoc)\b/},
  {id:'education',pattern:/\b(su pham|giao duc|giang day|giao vien)\b/},
  {id:'science',pattern:/\b(toan hoc|vat ly|hoa hoc|sinh hoc|nghien cuu khoa hoc|khoa hoc moi truong)\b/},
  {id:'law',pattern:/\b(luat|phap luat|chinh sach cong)\b/},
  {id:'creative',pattern:/\b(thiet ke|my thuat|kien truc|do hoa|sang tao noi dung|da phuong tien)\b/},
];

function inferCareerDomain(value:string):InterestDomainId|null {
  const q=norm(value);
  return careerDomainRules.find(rule=>rule.pattern.test(q))?.id??null;
}

function asksForSchoolRecommendations(value:string):boolean {
  const q=norm(value);
  return /\b(truong nao|chon duoc truong|chon dc truong|danh sach truong|truong phu hop|hoc truong nao|co the hoc truong nao)\b/.test(q);
}

/** Route career and school-choice questions to this account's verified, on-device context. */
export function isPersonalCareerAdviceQuestion(message: string): boolean {
  const q = norm(message);
  if (/\b(diem chuan|diem trung tuyen|ma nganh|ma truong|chi tieu|hoc phi|han nop|deadline|to hop xet tuyen|phuong thuc xet tuyen|dieu kien xet tuyen|nguong nhan ho so)\b/.test(q)) return false;
  const careerTopic = /\b(huong nghiep|dinh huong nghe|chon nganh|chon nghe|tu van nganh|nganh hoc|nganh nao|nganh nghe|nghe nghiep)\b/.test(q);
  const asksForGuidance = /\b(nao|the nao|nen|phu hop|voi toi|voi em|cua toi|cua em|ban than|chon|dinh huong|tu van)\b/.test(q);
  const schoolChoice = asksForSchoolRecommendations(message);
  const profileBasis = /\b(diem|hoc ba|ho so|ket qua hoc tap|dua vao|dua tren|cua toi|cua em|cua tui|cua minh|tui|em|minh)\b/.test(q);
  const explicitField = inferCareerDomain(message)!==null;
  return (careerTopic && asksForGuidance) || (schoolChoice && (profileBasis || explicitField));
}

const careerSubjectCode = (subject: string): keyof typeof careerSubjectLabels | null => {
  const match = Object.entries(careerSubjectLabels).find(([, label]) => norm(label) === norm(subject));
  return match ? match[0] as keyof typeof careerSubjectLabels : null;
};

/**
 * Uses only this signed-in learner's server-confirmed ORIGO/Seed snapshot.
 * Academic marks identify evidence to explore, never occupational aptitude.
 * SCI/MAS/CSL proxies are disclosed but never used to rank careers.
 */
export function answerPersonalCareerAdvice(
  context: PersonalLearningContext | null,
  uid: string,
  question: string,
): AdvisorLocalAnswer {
  if (context?.isAdminPreview === true) {
    return { answer: 'Chế độ xem trước của quản trị viên không được dùng để kết luận hướng nghiệp cá nhân. Hãy đăng nhập bằng tài khoản học sinh để CLA đối chiếu đúng hồ sơ ORIGO của người học.' };
  }
  if (context?.dynamicState?.scope === 'demo') {
    return { answer: 'Hồ sơ hiện thuộc phạm vi DEMO. CLA không dùng dữ liệu minh họa để tư vấn ngành cho một học sinh thật. Hãy chuyển sang hồ sơ học sinh đã được xác minh trong ORIGO.' };
  }

  const profileReady = context?.hasProfile === true && context.loading !== true && context.syncing !== true;
  const state = context?.transcript ?? null;
  const transcriptReady = Boolean(
    state && state.userId === uid && state.status === 'ready' && state.data && state.source
  );
  if (!profileReady && !transcriptReady) {
    const waiting = context?.loading === true || context?.syncing === true
      || state?.status === 'loading' || state?.status === 'syncing';
    return {
      answer: waiting
        ? 'CLA đang xác minh hồ sơ ORIGO và học bạ của tài khoản này. Mình chưa đưa ra nhận định ngành học cho đến khi dữ liệu máy chủ được xác nhận; bạn thử gửi lại sau khi đồng bộ hoàn tất.'
        : 'Mình chưa có hồ sơ ORIGO hoặc học bạ đã xác minh của tài khoản này, nên chưa thể tư vấn cá nhân mà không đoán. Hãy hoàn thiện mục tiêu trong ORIGO và đồng bộ học bạ trước nhé.',
      destination: '/origo/profile',
      linkLabel: 'Mở hồ sơ ORIGO',
    };
  }

  const profile = profileReady ? context?.profile : undefined;
  const dynamic = profileReady ? context?.dynamicState ?? null : null;
  const goalMajor = profile?.targetMajor && profile.targetMajor !== '--' ? profile.targetMajor.trim() : '';
  const goalUniversity = profile?.targetUniversity && profile.targetUniversity !== '--' ? profile.targetUniversity.trim() : '';

  let latestTerm: TranscriptView['terms'][number] | null = null;
  if (transcriptReady && state?.data) {
    for (let i = state.data.terms.length - 1; i >= 0; i--) {
      const term = state.data.terms[i];
      if (term.subjects.some(row => row.average !== null || row.provisional !== null)) {
        latestTerm = term;
        break;
      }
    }
  }

  let schoolEvidence: SchoolEvidence | null = null;
  if (latestTerm && state?.source) {
    const scores: SchoolEvidence['scores'] = {};
    for (const row of latestTerm.subjects) {
      if (!finiteIn(row.average, 0, 10)) continue;
      const code = careerSubjectCode(row.subject);
      if (code) scores[code] = row.average;
    }
    if (Object.keys(scores).length) {
      schoolEvidence = {
        termId: latestTerm.grade + ':' + latestTerm.semester,
        termLabel: gradeLabel(latestTerm.grade) + ' · ' + semesterLabel(latestTerm.semester),
        scores,
        source: state.source,
      };
    }
  }

  const completeSubjects = latestTerm?.subjects
    .filter(row => finiteIn(row.average, 0, 10))
    .map(row => ({ subject: row.subject, score: row.average as number }))
    ?? [];
  const strongestSubjects = [...completeSubjects].sort((a,b) => b.score - a.score).slice(0,3);
  const subjectsToReview = [...completeSubjects].sort((a,b) => a.score - b.score).slice(0,2);
  const domainEvidence = schoolEvidence
    ? exploreCareer({}, schoolEvidence, null).rows.filter(row => row.academic !== null)
      .sort((a,b) => (b.academic ?? -1) - (a.academic ?? -1)).slice(0,3)
    : [];
  const savedCareerProfile=context?.careerExploration??null;
  const careerPreferenceEvidence=exploreCareer(savedCareerProfile?.ratings??{},schoolEvidence,
    savedCareerProfile?.combineWithAcademic?savedCareerProfile.interestWeight:null);
  const ratedCareerDomains=careerPreferenceEvidence.rows.filter(row=>row.interest!==null)
    .sort((a,b)=>(b.interest??-1)-(a.interest??-1)).slice(0,3);
  const selectedActivities=careerActivityOptions.filter(item=>savedCareerProfile?.activities.includes(item.id)).map(item=>item.label);
  const selectedSkills=careerSkillOptions
    .filter(item=>savedCareerProfile?.skills[item.id]!==undefined)
    .sort((a,b)=>(savedCareerProfile?.skills[b.id]??-1)-(savedCareerProfile?.skills[a.id]??-1))
    .slice(0,4);
  const selectedValues=careerValueOptions.filter(item=>savedCareerProfile?.values.includes(item.id)).map(item=>item.label);
  const selectedWorkPreferences=careerWorkPreferenceOptions.filter(item=>savedCareerProfile?.workPreferences.includes(item.id)).map(item=>item.label);
  const hasOtherSelfReport=Boolean(savedCareerProfile && (
    selectedActivities.length || selectedSkills.length || selectedValues.length || selectedWorkPreferences.length
    || savedCareerProfile.experienceSummary.trim() || savedCareerProfile.evidenceSummary.trim()
  ));
  const askedForPersonalFit = /phu hop|nen chon|chon nganh/.test(norm(question));
  const lines: string[] = ['MÌNH ĐÃ ĐỐI CHIẾU HỒ SƠ ĐÃ XÁC MINH CỦA BẠN'];
  if(ratedCareerDomains.length){
    lines.push('- Sở thích nghề nghiệp bạn tự đánh giá và đã lưu trong ATLAS: '+ratedCareerDomains.map(row=>row.label+' '+row.interest+'/100').join(' · ')+'. Đây là tự báo cáo, không phải kết quả trắc nghiệm tâm lý.');
  }else if(hasOtherSelfReport){
    lines.push('- Hồ sơ ATLAS có hoạt động, kỹ năng, giá trị hoặc môi trường làm việc do bạn tự khai; đây là manh mối để chọn trải nghiệm, chưa phải kết quả đánh giá nghề nghiệp.');
  }else if(context?.careerExplorationStatus==='unavailable'){
    lines.push('- Chưa thể xác minh hồ sơ hướng nghiệp đã lưu trong ATLAS vì quyền đọc Firestore chưa sẵn sàng; CLA không giả định hoặc tự điền sở thích.');
  }else{
    lines.push('- Chưa có dữ liệu đã xác minh về sở thích nghề nghiệp được lưu trong ATLAS; CLA không tự suy ra sở thích từ điểm học bạ.');
  }
  if(selectedActivities.length) lines.push('- Hoạt động bạn muốn làm: '+selectedActivities.join(' · ')+'. Đây là lựa chọn tự khai, không phải bằng chứng năng lực.');
  if(selectedSkills.length) lines.push('- Kỹ năng bạn tự đánh giá (thang 0–4): '+selectedSkills.map(item=>item.label+' '+savedCareerProfile!.skills[item.id]+'/4').join(' · ')+'. Cần đối chiếu với sản phẩm hoặc phản hồi thực tế.');
  if(selectedValues.length) lines.push('- Giá trị nghề nghiệp bạn ưu tiên: '+selectedValues.join(' · ')+'.');
  if(selectedWorkPreferences.length) lines.push('- Môi trường làm việc bạn mong muốn: '+selectedWorkPreferences.join(' · ')+'. Đây là sở thích hiện tại, không phải điều kiện loại trừ ngành.');
  if(savedCareerProfile?.experienceSummary.trim()) lines.push('- Dự án, kinh nghiệm và hoạt động bạn tự mô tả: '+savedCareerProfile.experienceSummary.trim());
  if(savedCareerProfile?.evidenceSummary.trim()) lines.push('- Minh chứng bạn cho biết có thể đối chiếu: '+savedCareerProfile.evidenceSummary.trim());
  if (goalMajor || goalUniversity) {
    lines.push('- Mục tiêu đang lưu trong ORIGO: ' + [goalMajor ? 'ngành ' + goalMajor : '', goalUniversity ? 'trường ' + goalUniversity : ''].filter(Boolean).join(' · ') + '. Đây là nguyện vọng bạn đã khai báo, không phải kết luận hệ thống rằng ngành đó chắc chắn phù hợp.');
  } else {
    lines.push('- ORIGO hiện chưa ghi nhận ngành hoặc trường mục tiêu.');
  }

  if (profileReady && dynamic) {
    const gpa = [
      ['Lớp 10', dynamic.academic.gpa10],
      ['Lớp 11', dynamic.academic.gpa11],
      ['Lớp 12', dynamic.academic.gpa12],
      ['Tổng quan', dynamic.academic.overall],
    ].filter(([,value]) => finiteIn(value,0,10)) as Array<[string,number]>;
    if (gpa.length) lines.push('- Điểm trung bình đã ghi nhận: ' + gpa.map(([label,value]) => label + ' ' + value.toFixed(2) + '/10').join(' · ') + '.');
    const behavior = dynamic.behavior;
    const behaviorNotes = [
      finiteIn(behavior.hours,0,168) ? 'quỹ học tự ghi nhận ' + behavior.hours.toFixed(1) + ' giờ/tuần' : '',
      finiteIn(behavior.completion,0,100) ? 'hoàn thành kế hoạch ' + behavior.completion.toFixed(0) + '%' : '',
      finiteIn(behavior.motivation,0,100) ? 'động lực tự đánh giá ' + behavior.motivation.toFixed(0) + '/100' : '',
    ].filter(Boolean);
    if (behaviorNotes.length) lines.push('- Điều kiện triển khai việc khám phá ngành: ' + behaviorNotes.join(' · ') + '. Các dữ liệu này dùng để thiết kế bước trải nghiệm vừa sức, không dùng để chấm mức độ hợp nghề.');
    const proxy = (['SCI','MAS','CSL'] as const)
      .filter(code => finiteIn(dynamic.cognitive[code],0,100))
      .map(code => code + ' ' + dynamic.cognitive[code] + '/100');
    if (proxy.length) lines.push('- NOESIS hiện có proxy thử nghiệm: ' + proxy.join(' · ') + '. Đây là chỉ báo về quá trình học/động lực/chiến lược theo dữ liệu hiện có, chưa phải thang đo tâm trắc hay bài kiểm tra năng khiếu; CLA không dùng chúng để xếp hạng ngành.');
  }

  if (latestTerm) {
    const sourceLabel = state?.source === 'legacy' ? 'hồ sơ lịch sử đã đối soát' : 'bảng điểm ORIGO';
    lines.push('- Học bạ: học kỳ gần nhất có dữ liệu là ' + gradeLabel(latestTerm.grade) + ' · ' + semesterLabel(latestTerm.semester) + ' (' + sourceLabel + ').');
    if (strongestSubjects.length) lines.push('- Môn có điểm cao hơn trong học kỳ này: ' + strongestSubjects.map(row => row.subject + ' ' + row.score.toFixed(1) + '/10').join(' · ') + '. Đây là kết quả học tập quan sát được, không tự chứng minh năng khiếu nghề.');
    if (subjectsToReview.length) lines.push('- Môn nên rà soát thêm: ' + subjectsToReview.map(row => row.subject + ' ' + row.score.toFixed(1) + '/10').join(' · ') + '. Không nên loại một ngành chỉ vì điểm một môn hiện tại.');
    if (!completeSubjects.length) lines.push('- Học kỳ gần nhất chỉ có điểm tạm tính/chưa đủ điểm trung bình hoàn chỉnh; CLA không xếp hạng môn và không lấy học kỳ cũ thay thế.');
  } else if (transcriptReady || (state?.userId === uid && state.status === 'empty')) {
    lines.push('- Học bạ đã được xác minh nhưng hiện chưa có điểm quan sát đủ điều kiện; CLA chưa thể phân tích thế mạnh môn học.');
  } else {
    lines.push('- Học bạ chưa sẵn sàng hoặc chưa được xác minh cho tài khoản này; CLA không suy ra môn mạnh/yếu từ GPA mặc định.');
  }

  if (domainEvidence.length) {
    lines.push('- Nhóm lĩnh vực có môn học liên quan đã có đủ điểm trong cùng học kỳ để tham khảo: ' +
      domainEvidence.map(row => {
        const subjects = row.subjects.filter(subject => subject.score !== null)
          .map(subject => careerSubjectLabels[subject.code] + ' ' + subject.score!.toFixed(1) + '/10').join(' + ');
        return row.label + ' — ' + subjects + ' (điểm học tập tham khảo ' + row.academic + '/100; ví dụ lĩnh vực: ' + row.careerAreas.slice(0,3).join(', ') + ')';
      }).join('; ') +
      '. Đây chỉ là gợi ý hoạt động/ngành để trải nghiệm dựa trên môn học liên quan, không phải bảng xếp hạng độ phù hợp nghề nghiệp.');
  }

  const schoolChoiceIntent=asksForSchoolRecommendations(question);
  const selectedDomain=inferCareerDomain(question)??inferCareerDomain(goalMajor);
  if(selectedDomain){
    const preference=careerPreferenceEvidence.rows.find(row=>row.id===selectedDomain);
    if(preference&&preference.interest!==null){
      lines.push('SỞ THÍCH ĐÃ LƯU CHO NHÓM '+preference.label.toUpperCase()+': '+preference.interest+'/100 theo tự đánh giá của bạn.');
      const answers=savedCareerProfile?.conditionAnswers[selectedDomain];
      const answerLabel=(value:CareerConditionAnswer|undefined)=>value==='YES'?'Có':value==='NO'?'Không':value==='UNSURE'?'Chưa chắc':null;
      const reflections=[
        answerLabel(answers?.first)?preference.conditionChecks[0]+' — '+answerLabel(answers?.first):'',
        answerLabel(answers?.second)?preference.conditionChecks[1]+' — '+answerLabel(answers?.second):'',
      ].filter(Boolean);
      if(reflections.length)lines.push('TỰ ĐỐI CHIẾU ĐIỀU KIỆN CÁ NHÂN: '+reflections.join(' · ')+'. Đây là phản hồi tự khai, không phải tiêu chí tự động loại ngành.');
      if(preference.preferenceIndex!==null)lines.push('Chỉ số ưu tiên do bạn tự chọn trọng số: '+preference.preferenceIndex+'/100. Không phải chỉ số phù hợp nghề đã kiểm định.');
    }
  }
  if(schoolChoiceIntent&&!selectedDomain){
    lines.push('ĐỂ LỌC TRƯỜNG THEO HỒ SƠ: ORIGO chưa ghi ngành mục tiêu và câu hỏi chưa nêu rõ lĩnh vực. Bạn muốn tìm trường theo nhóm ngành nào?');
  } else if(schoolChoiceIntent&&selectedDomain){
    const domainLabel=interestDomains.find(item=>item.id===selectedDomain)?.label??'lĩnh vực đã chọn';
    const programs=matchNationalPrograms(
      {year:2026,interest:'',region:'ALL',combination:''},
      [selectedDomain],
      schoolEvidence,
    );
    const supported=programs.flatMap(program=>program.academicEvidence.map(evidence=>({program,evidence})))
      .sort((a,b)=>b.evidence.schoolTotal-a.evidence.schoolTotal||a.program.university.localeCompare(b.program.university,'vi'));
    const selected:Array<typeof supported[number]>=[];
    const seenPrograms=new Set<string>();
    for(const item of supported){
      const key=[item.program.universityId,item.program.campus,item.program.code].join('|');
      if(seenPrograms.has(key))continue;
      seenPrograms.add(key);selected.push(item);
      if(selected.length===5)break;
    }
    if(selected.length){
      lines.push('ĐỐI CHIẾU TRƯỜNG CÓ NGÀNH LIÊN QUAN — '+domainLabel+' (dữ liệu tuyển sinh 2026):');
      lines.push(selected.map((item,index)=>{
        const subjects=item.evidence.subjectScores.map(subject=>careerSubjectLabels[subject.subject]+' '+subject.score.toFixed(1)).join(' + ');
        return (index+1)+'. '+item.program.university+' — '+item.program.major+' ('+item.program.code+') · tổ hợp '+item.evidence.combination+' · điểm các môn trong học kỳ '+item.evidence.schoolTotal.toFixed(2)+'/30 ['+subjects+'] · '+item.evidence.method;
      }).join('\n'));
      lines.push('CÁCH ĐỌC: danh sách trên ưu tiên các chương trình có tổ hợp tuyển sinh được nguồn ghi nhận và có đủ môn để đối chiếu với điểm học bạ cùng học kỳ của bạn. Tổng /30 ở đây là tổng điểm học bạ tham khảo, KHÔNG phải điểm thi THPT, điểm xét tuyển chính thức hay xác suất đỗ. Không dùng nó để kết luận đủ điều kiện trúng tuyển.');
    } else {
      const catalogue=programs.slice(0,5);
      lines.push('CHƯA CÓ TRƯỜNG NÀO ĐỦ BẰNG CHỨNG ĐỂ XẾP THEO ĐIỂM: dữ liệu hiện tại chưa có tổ hợp công bố khớp đầy đủ với các môn có điểm đã xác minh trong cùng học kỳ. Điều này không có nghĩa bạn không đủ điều kiện.');
      if(catalogue.length){
        lines.push('Một số chương trình '+domainLabel+' có trong danh mục 2026 để tiếp tục đối chiếu: '+catalogue.map(item=>item.university+' — '+item.major+' ('+item.code+')').join('; ')+'. Danh sách này chưa được xếp theo điểm của bạn.');
      } else {
        lines.push('Danh mục hiện tại chưa có chương trình '+domainLabel+' đủ thông tin để liệt kê; không suy rộng ra rằng không có trường đào tạo lĩnh vực này.');
      }
    }
    lines.push('PHẠM VI NGUỒN: danh mục tuyển sinh rà soát đến '+officialAdmissionRegistryMeta.lastReviewedAt+'. '+officialAdmissionRegistryMeta.coverageStatement+' Bộ đối chiếu này chưa có dữ liệu 2027; cần kiểm tra đề án chính thức của từng trường khi công bố.');
  }

  lines.push(ratedCareerDomains.length || hasOtherSelfReport
    ? 'GIỚI HẠN CỦA HỒ SƠ: sở thích, kỹ năng, giá trị, môi trường làm việc và trải nghiệm trong ATLAS là dữ liệu tự khai, chưa phải thang đo tâm trắc hoặc năng lực nghề đã kiểm định. Điểm học tập chỉ là bằng chứng học tập tham khảo; CLA không kết luận nghề phù hợp duy nhất hay xác suất thành công.'
    : context?.careerExplorationStatus==='unavailable'
      ? 'GIỚI HẠN CỦA HỒ SƠ: không thể xác minh hồ sơ hướng nghiệp đã lưu vì quyền đọc Firestore chưa sẵn sàng. CLA chỉ sử dụng dữ liệu ORIGO đã xác minh và lĩnh vực bạn nêu trong câu hỏi.'
      : 'GIỚI HẠN CỦA HỒ SƠ: chưa có đánh giá sở thích và điều kiện nghề nghiệp được lưu. ORIGO hiện ghi nhận mục tiêu, học bạ và một số thói quen học tập; CLA không tự suy ra sở thích từ điểm số.');
  if(schoolChoiceIntent){
    lines.push('BƯỚC TIẾP THEO ĐỂ XẾP PHƯƠNG ÁN: Bạn dự định xét tuyển theo học bạ, điểm thi tốt nghiệp THPT, HSA, TSA, V-SAT hay chứng chỉ quốc tế? Khi biết phương thức, CLA sẽ đối chiếu đúng thang điểm và điều kiện của từng trường; không lấy điểm học bạ so trực tiếp với điểm chuẩn thi.');
  } else {
    lines.push('CÁCH CHỌN NGÀNH TỪ HỒ SƠ NÀY: (1) dùng các môn học và nhóm lĩnh vực nêu trên để chọn 2–3 hướng trải nghiệm; (2) thử một nhiệm vụ nhỏ ở mỗi hướng và tự ghi nhận mức hứng thú, mức kiên trì, sản phẩm tạo ra; (3) đưa các hướng còn quan tâm sang ATLAS để đối chiếu chương trình đào tạo, tổ hợp, phương thức và điều kiện tuyển sinh bằng nguồn chính thức.');
    lines.push(hasOtherSelfReport
      ? 'Bước tiếp theo: chọn 2–3 hoạt động trong hồ sơ để thực hiện một dự án nhỏ; ghi lại vai trò, sản phẩm và phản hồi. Sau đó đối chiếu trải nghiệm với chương trình đào tạo, không dùng tự đánh giá đơn lẻ để chốt ngành.'
      : askedForPersonalFit
        ? 'Để xác định hướng phù hợp hơn, bạn thích hoạt động nào nhất — phân tích số liệu/công nghệ, chăm sóc và hỗ trợ con người, nghiên cứu khoa học, thiết kế sáng tạo, hay tổ chức/kinh doanh?'
        : 'Để mình thu hẹp hướng đi thay vì đoán sở thích, bạn thích hoạt động nào nhất — phân tích số liệu/công nghệ, chăm sóc và hỗ trợ con người, nghiên cứu khoa học, thiết kế sáng tạo, hay tổ chức/kinh doanh?');
  }

  return {
    answer: lines.join('\n\n'),
    destination: schoolChoiceIntent ? '/atlas/vietnam' : latestTerm ? '/origo/transcript' : '/origo/profile',
    linkLabel: schoolChoiceIntent ? 'Mở danh mục ngành và trường ATLAS' : latestTerm ? 'Xem học bạ ORIGO' : 'Mở hồ sơ ORIGO',
  };
}

/** Build a weekly study plan from this account's verified transcript and observed study capacity.
 * Time is never invented: when weekly study hours are missing, the response gives priorities but no hour allocation.
 * Load adjustment thresholds are transparent planning heuristics, not validated intervention effects.
 */

function profileOnlyLearningEvidence(context: PersonalLearningContext | null, question?: string): string {
  const ready = context?.hasProfile === true && context.loading !== true && context.syncing !== true;
  const profile = ready ? context?.profile : undefined;
  const behavior = ready ? context?.dynamicState?.behavior : undefined;
  if (!profile) return '';

  const q = norm(question ?? '');
  const questionNote = /\b(diem manh|uu diem|mon nao gioi|mon gioi)\b/.test(q)
    ? 'Chưa có bảng điểm đã xác minh nên CLA chưa thể xác định môn học là điểm mạnh.'
    : /\b(cai thien|diem yeu|can lam gi|nen lam gi|nen thay doi|tot hon|kho khan|lo hong)\b/.test(q)
      ? 'Chưa có bảng điểm đã xác minh nên CLA chưa thể xếp hạng môn cần cải thiện; phần gợi ý dưới đây chỉ dựa trên hồ sơ và hành vi đã ghi nhận.'
      : /\b(vi sao|tai sao|nguyen nhan|ly do)\b/.test(q)
        ? 'Dữ liệu hiện có chưa đủ để kết luận nguyên nhân học tập; các chỉ số dưới đây chỉ cho biết tín hiệu cần kiểm tra.'
        : '';
  const demoNote = context?.dynamicState?.scope === 'demo'
    ? 'Lưu ý: dữ liệu hồ sơ hiện thuộc phạm vi DEMO, chỉ minh họa cách phân tích, không đại diện cho kết quả học tập thực đã xác minh.'
    : '';

  const hours = behavior?.hours !== null && behavior?.hours !== undefined
    ? (finiteIn(behavior.hours, 0, 168) ? behavior.hours : null)
    : finiteIn(profile.studyHoursPerWeek, 0, 168) ? profile.studyHoursPerWeek : null;
  const practice = behavior?.practice !== null && behavior?.practice !== undefined
    ? (finiteIn(behavior.practice, 0, 100) ? behavior.practice : null)
    : finiteIn(profile.practiceTestsPerWeek, 0, 100) ? profile.practiceTestsPerWeek : null;
  const completion = behavior?.completion !== null && behavior?.completion !== undefined
    ? (finiteIn(behavior.completion, 0, 100) ? behavior.completion : null)
    : finiteIn(profile.planCompletionRate, 0, 100) ? profile.planCompletionRate : null;
  const motivation = behavior?.motivation !== null && behavior?.motivation !== undefined
    ? (finiteIn(behavior.motivation, 0, 100) ? behavior.motivation : null)
    : finiteIn(profile.motivationLevel, 0, 100) ? profile.motivationLevel : null;

  const observations: string[] = [];
  const recommendations: string[] = [];
  if (hours !== null) observations.push('Quỹ thời gian học tự ghi nhận: ' + hours.toFixed(1) + ' giờ/tuần');
  if (practice !== null) observations.push('Bài thi thử tự ghi nhận: ' + practice.toFixed(1) + ' bài/tuần');
  if (completion !== null) {
    observations.push('Tỷ lệ hoàn thành kế hoạch: ' + completion.toFixed(0) + '%');
    if (completion < 50) recommendations.push('Tỷ lệ hoàn thành còn thấp; giảm số đầu việc, chia nhiệm vụ thành phiên ngắn và chốt một kết quả kiểm tra được mỗi phiên.');
    else if (completion < 70) recommendations.push('Tăng tính ổn định trước khi tăng khối lượng; đặt mục tiêu tuần vừa sức và rà lại phần chưa hoàn thành.');
    else recommendations.push('Tỷ lệ hoàn thành đang tương đối tốt; giữ nhịp hiện tại và chỉ tăng tải sau khi duy trì ổn định qua chu kỳ tiếp theo.');
  }
  if (motivation !== null) {
    observations.push('Mức động lực tự báo cáo: ' + motivation.toFixed(0) + '/100');
    if (motivation < 40) recommendations.push('Động lực tự báo cáo thấp; bắt đầu bằng mục tiêu nhỏ, rõ thời điểm kết thúc và theo dõi tiến độ thay vì chờ có hứng mới học.');
  }
  if (profile.taskAbandonmentRate !== undefined && finiteIn(profile.taskAbandonmentRate, 0, 100)) {
    observations.push('Tỷ lệ bỏ dở nhiệm vụ tự báo cáo: ' + profile.taskAbandonmentRate.toFixed(0) + '%');
    if (profile.taskAbandonmentRate >= 50) recommendations.push('Tỷ lệ bỏ dở cao; giảm số việc làm đồng thời và hoàn thành từng nhiệm vụ trước khi chuyển việc.');
  }
  if (profile.contextSwitchRate !== undefined && finiteIn(profile.contextSwitchRate, 0, 100)) {
    observations.push('Tần suất chuyển ngữ cảnh tự báo cáo: ' + profile.contextSwitchRate.toFixed(0) + '%');
    if (profile.contextSwitchRate >= 50) recommendations.push('Hạn chế đổi môn giữa phiên; gom bài cùng môn vào một khoảng học riêng.');
  }
  if (profile.goalSwitchFrequency !== undefined && finiteIn(profile.goalSwitchFrequency, 0, 1000)) {
    observations.push('Số lần đổi mục tiêu tự báo cáo: ' + profile.goalSwitchFrequency.toFixed(0) + ' lần/tháng');
    if (profile.goalSwitchFrequency >= 3) recommendations.push('Giữ một mục tiêu chính trong chu kỳ tuần và ghi lý do trước khi thay đổi.');
  }
  if (profile.learningStrategy !== undefined && finiteIn(profile.learningStrategy, 0, 100)) {
    observations.push('Mức chiến lược học tập tự báo cáo: ' + profile.learningStrategy.toFixed(0) + '/100');
    if (profile.learningStrategy < 50) recommendations.push('Thử chu trình: tự nhớ lại kiến thức, luyện theo chủ đề, chữa lỗi và ôn lại lỗi sau một khoảng thời gian.');
  }
  const cognitive = (['SCI','CSL','GVI','FRI'] as const)
    .map(code => ({code,value:observedCognitive(context?.cognitive,code)}))
    .filter(item => item.value !== null);
  if (cognitive.length) observations.push('Các chỉ số nhận thức dạng proxy đã có: ' + cognitive.map(item => item.code + ' ' + item.value + '/100').join(' · ') + '; đây là chỉ báo thử nghiệm, không phải chẩn đoán.');
  const temporal = context?.temporalReport;
  const completionDelta = temporal?.status === 'DESCRIPTIVE'
    ? temporal.series.find(item => item.metric === 'planCompletionRate' && item.status === 'DESCRIPTIVE')?.delta ?? null
    : null;
  if (completionDelta !== null && finiteIn(completionDelta,-100,100)) {
    observations.push('Biến động tỷ lệ hoàn thành trong chuỗi quan sát: ' + (completionDelta > 0 ? '+' : '') + completionDelta.toFixed(1) + ' điểm');
    if (completionDelta <= -10) recommendations.push('Tỷ lệ hoàn thành đang giảm; tạm giảm tải và kiểm tra lại nguyên nhân thực tế trước khi thêm giờ học.');
    else if (completionDelta >= 10) recommendations.push('Tỷ lệ hoàn thành có xu hướng tăng; tiếp tục theo dõi thêm chu kỳ trước khi kết luận đã tiến bộ bền vững.');
  }
  if (!observations.length) return [questionNote,demoNote,'Hồ sơ đã được xác minh nhưng chưa có chỉ số học tập đủ rõ để phân tích; CLA sẽ không tự điền dữ liệu còn thiếu.'].filter(Boolean).join('\n\n');
  return [questionNote,demoNote,'DỮ LIỆU HỌC TẬP CÓ THỂ DÙNG NGAY\n' + observations.map(value => '- ' + value).join('\n') +
    (recommendations.length ? '\n\nGỢI Ý CẢI THIỆN TỪ DỮ LIỆU\n' + recommendations.map(value => '- ' + value).join('\n') : '') +
    '\n\nLưu ý: các chỉ số hành vi là dữ liệu tự báo cáo/proxy; chúng gợi ý điểm cần thử điều chỉnh, không tự chứng minh nguyên nhân hay hiệu quả.'].filter(Boolean).join('\n\n');
}

function learningQuestionLead(question: string | undefined, ranked: Array<{subject:string;score:number;change:number|null}>): string {
  if (!question) return '';
  const q = norm(question);
  const strengths = [...ranked].sort((a,b)=>b.score-a.score).slice(0,3);
  const weak = ranked.slice(0,3);
  if (/\b(diem manh|uu diem|mon nao gioi|mon gioi|mon nao tot|lam tot|tien bo)\b/.test(q)) {
    if (!strengths.length) return 'Mình chưa có điểm trung bình hoàn chỉnh để xác định môn đang là điểm mạnh. ';
    return 'ĐIỂM MẠNH THEO BẢNG ĐIỂM: ' + strengths.map(item=>item.subject+' '+item.score.toFixed(1)+'/10').join(' · ') +
      '. Đây là các môn có điểm cao hơn trong học kỳ đang xét, không đồng nghĩa năng lực cố định.' +
      (strengths.some(item=>item.change!==null&&item.change>0) ? ' Có môn đang tăng so với học kỳ trước; xem diễn biến chi tiết bên dưới.' : '') + '\n\n';
  }
  if (/\b(vi sao|tai sao|nguyen nhan|ly do)\b/.test(q)) {
    return 'VỀ NGUYÊN NHÂN: Điểm số cho biết kết quả, không tự chứng minh vì sao kết quả xảy ra. CLA chỉ đối chiếu được xu hướng điểm và các tín hiệu thói quen đã ghi nhận; cần xem bài làm, dạng lỗi và lịch học thực tế để xác định nguyên nhân cụ thể.\n\n';
  }
  if (/\b(cai thien|diem yeu|can lam gi|nen lam gi|nen thay doi|tot hon|kho khan|lo hong)\b/.test(q)) {
    if (!weak.length) return 'Mình chưa có điểm trung bình hoàn chỉnh để xếp thứ tự môn cần cải thiện; phần gợi ý dưới đây chỉ dựa trên dữ liệu hành vi đã ghi nhận.\n\n';
    return 'ĐIỀU NÊN CẢI THIỆN TRƯỚC: ' + weak.map(item=>item.subject+' '+item.score.toFixed(1)+'/10').join(' · ') +
      '. Đây là nhóm môn có điểm thấp hơn trong học kỳ mới nhất, nên rà soát trước; không tự suy ra nguyên nhân hay độ quan trọng xét tuyển.\n\n';
  }
  return '';
}

export function answerPersonalLearningAdvice(
  context: PersonalLearningContext | null,
  uid: string,
  options: { focusLowestSubject?: boolean; additionalDailyHours?: number; question?: string } = {},
): AdvisorLocalAnswer {
  const requestedDailyIncrease = options.additionalDailyHours;
  const dailyIncrease = finiteIn(requestedDailyIncrease, 0.01, 12) ? requestedDailyIncrease : null;
  const weeklyIncrease = dailyIncrease === null ? null : Math.round(dailyIncrease * 7 * 10) / 10;
  const scenarioPrefix = dailyIncrease === null
    ? ''
    : 'Kịch bản thời gian: tăng thêm ' + dailyIncrease.toFixed(1) + ' giờ/ngày tương đương +' + weeklyIncrease!.toFixed(1) + ' giờ/tuần. Đây chỉ là phép tính thời gian, không dự báo mức tăng điểm.';
  const withScenario = (answer: string) => scenarioPrefix ? scenarioPrefix + '\n\n' + answer : answer;
  const profileEvidence = profileOnlyLearningEvidence(context, options.question);
  const withAvailableProfile = (answer: string) => withScenario(answer) + (profileEvidence ? '\n\n' + profileEvidence : '');
  const state = context?.transcript ?? null;
  if (!state || state.userId !== uid) {
    return {
      answer: withAvailableProfile(profileEvidence ? 'Hồ sơ học tập đã được xác minh, nhưng bảng điểm chưa sẵn sàng để đối chiếu. Mình sẽ chỉ dùng các chỉ số đã có và không tự suy ra điểm môn học.' : 'Mình đang xác minh dữ liệu của tài khoản hiện tại nên chưa thể lập kế hoạch cá nhân. Hãy đợi hồ sơ tải xong rồi hỏi lại nhé.'),
      destination: '/origo/transcript',
      linkLabel: 'Mở bảng điểm',
    };
  }
  if (state.status === 'loading' || state.status === 'syncing') {
    return {
      answer: withAvailableProfile('Bảng điểm của bạn đang được tải hoặc xác minh với máy chủ. Mình sẽ chưa xếp hạng môn học hay lập lịch từ dữ liệu chưa xác nhận; bạn thử gửi lại sau khi đồng bộ nhé.'),
      destination: '/origo/transcript',
      linkLabel: 'Kiểm tra trạng thái bảng điểm',
    };
  }
  if (state.status === 'error') {
    return {
      answer: withAvailableProfile('Hiện mình chưa đọc được bảng điểm từ máy chủ nên không muốn đoán môn nào cần ưu tiên. Bạn hãy kiểm tra kết nối và trạng thái đồng bộ trong Seed rồi thử lại.'),
      destination: '/origo/transcript',
      linkLabel: 'Kiểm tra bảng điểm',
    };
  }
  if (state.status !== 'ready' || !state.data) {
    return {
      answer: withAvailableProfile('Hồ sơ hiện chưa có bảng điểm đã xác minh. Bạn hãy nhập hoặc đồng bộ điểm trong Seed; khi có dữ liệu, mình sẽ xác định môn ưu tiên và xây kế hoạch theo quỹ thời gian thực tế.'),
      destination: '/origo/transcript',
      linkLabel: 'Bổ sung bảng điểm',
    };
  }

  // Use the newest term with any recorded grade. Never fall back to an older term
  // just because the newest term has incomplete marks.
  const terms = state.data.terms;
  let termIndex = -1;
  for (let i = terms.length - 1; i >= 0; i--) {
    if (terms[i].subjects.some(row => row.average !== null || row.provisional !== null)) {
      termIndex = i;
      break;
    }
  }
  if (termIndex < 0) {
    return {
      answer: withAvailableProfile('Bảng điểm chưa có điểm quan sát được trong học kỳ nào. Mình chưa thể xác định môn ưu tiên; hãy nhập điểm học kỳ trong Seed trước nhé.'),
      destination: '/origo/transcript',
      linkLabel: 'Hoàn thiện bảng điểm',
    };
  }

  const term = terms[termIndex];
  const ranked = term.subjects
    .filter(row => finiteIn(row.average, 0, 10))
    .map(row => ({ subject: row.subject, score: row.average as number }))
    .sort((a, b) => a.score - b.score);
  if (!ranked.length) {
    return {
      answer: withAvailableProfile('Học kỳ mới nhất có dữ liệu là ' + gradeLabel(term.grade) + ' · ' + semesterLabel(term.semester) + ', nhưng hiện chỉ có điểm tạm tính hoặc dữ liệu chưa hoàn chỉnh. Mình sẽ không dùng điểm tạm tính để xếp hạng. Hãy hoàn thiện điểm trung bình học kỳ rồi hỏi lại nhé.'),
      destination: '/origo/transcript',
      linkLabel: 'Hoàn thiện bảng điểm',
    };
  }

  const withTrend = ranked.map(item => {
    let previous: number | null = null;
    for (let i = termIndex - 1; i >= 0; i--) {
      const row = terms[i].subjects.find(candidate => candidate.subject === item.subject);
      if (row?.average !== null && row?.average !== undefined && finiteIn(row.average, 0, 10)) {
        previous = row.average;
        break;
      }
    }
    return { ...item, change: previous === null ? null : Math.round((item.score - previous) * 10) / 10 };
  });
  const priorities = withTrend.slice(0, Math.min(3, withTrend.length));
  const period = gradeLabel(term.grade) + ' · ' + semesterLabel(term.semester);
  const scoreList = priorities.map(item => item.subject + ': ' + item.score.toFixed(1) + '/10').join('; ');
  const trendText = priorities.flatMap(item => item.change === null ? [] : [
    item.change > 0 ? item.subject + ' tăng ' + item.change.toFixed(1) + ' điểm so với học kỳ có dữ liệu trước đó'
      : item.change < 0 ? item.subject + ' giảm ' + Math.abs(item.change).toFixed(1) + ' điểm so với học kỳ có dữ liệu trước đó'
      : item.subject + ' giữ nguyên điểm so với học kỳ có dữ liệu trước đó'
  ]).join('; ');
  const focusAdvice = priorities.length === 1
    ? priorities[0].subject + ' là môn duy nhất hiện có điểm trung bình hoàn chỉnh trong học kỳ mới nhất; chưa đủ dữ liệu để so sánh với các môn khác.'
    : 'Theo điểm trung bình hoàn chỉnh trong cùng học kỳ, ' + priorities.map(item => item.subject).join(', ') + ' là nhóm môn nên ưu tiên rà soát trước. Thứ tự được xếp theo điểm hiện tại từ thấp lên cao, không phải theo độ quan trọng của tổ hợp xét tuyển.';

  const profileReady = context?.hasProfile === true && context.loading !== true && context.syncing !== true;
  const profile = profileReady ? context?.profile : undefined;
  const behavior = profileReady ? context?.dynamicState?.behavior : undefined;
  const profileHours = profile && finiteIn(profile.studyHoursPerWeek, 0.01, 168) ? profile.studyHoursPerWeek : null;
  const hours = behavior?.hours !== null && behavior?.hours !== undefined
    ? (finiteIn(behavior.hours, 0, 168) ? behavior.hours : null)
    : profileHours;
  const practice = behavior?.practice !== null && behavior?.practice !== undefined
    ? (finiteIn(behavior.practice, 0, 100) ? behavior.practice : null)
    : profile && finiteIn(profile.practiceTestsPerWeek, 0.01, 100) ? profile.practiceTestsPerWeek : null;
  const completion = behavior?.completion !== null && behavior?.completion !== undefined
    ? (finiteIn(behavior.completion, 0, 100) ? behavior.completion : null)
    : profile && finiteIn(profile.planCompletionRate, 0.01, 100) ? profile.planCompletionRate : null;
  const motivation = behavior?.motivation !== null && behavior?.motivation !== undefined
    ? (finiteIn(behavior.motivation, 0, 100) ? behavior.motivation : null)
    : profile && finiteIn(profile.motivationLevel, 0.01, 100) ? profile.motivationLevel : null;

  let loadFactor = 1;
  const loadReasons: string[] = [];
  if (completion !== null && completion < 50) {
    loadFactor = Math.min(loadFactor, 0.75);
    loadReasons.push('Tỷ lệ hoàn thành kế hoạch hiện ghi nhận ' + completion.toFixed(0) + '%, nên CLA tạm giảm 25% khối lượng so với quỹ giờ tự báo cáo.');
  } else if (completion !== null && completion < 70) {
    loadFactor = Math.min(loadFactor, 0.9);
    loadReasons.push('Tỷ lệ hoàn thành hiện ghi nhận ' + completion.toFixed(0) + '%, nên CLA tạm giảm 10% khối lượng để dễ duy trì.');
  }
  const abandonment = profileReady && profile && finiteIn(profile.taskAbandonmentRate, 0, 100) ? profile.taskAbandonmentRate : null;
  const contextSwitch = profileReady && profile && finiteIn(profile.contextSwitchRate, 0, 100) ? profile.contextSwitchRate : null;
  const goalSwitch = profileReady && profile && finiteIn(profile.goalSwitchFrequency, 0, 1000) ? profile.goalSwitchFrequency : null;
  const learningStrategy = profileReady && profile && finiteIn(profile.learningStrategy, 0, 100) ? profile.learningStrategy : null;
  if (abandonment !== null && abandonment >= 50) {
    loadFactor = Math.min(loadFactor, 0.85);
    loadReasons.push('Tỷ lệ bỏ dở nhiệm vụ tự báo cáo là ' + abandonment.toFixed(0) + '%, nên chia nhỏ đầu việc và tránh tăng tải.');
  }
  const temporal = profileReady ? context?.temporalReport ?? null : null;
  const completionTrend = temporal?.status === 'DESCRIPTIVE'
    ? temporal.series.find(item => item.metric === 'planCompletionRate' && item.status === 'DESCRIPTIVE')?.delta ?? null
    : null;
  if (completionTrend !== null && finiteIn(completionTrend, -100, 100) && completionTrend <= -10) {
    loadFactor = Math.min(loadFactor, 0.85);
    loadReasons.push('Chuỗi quan sát lịch sử ghi nhận tỷ lệ hoàn thành giảm ' + Math.abs(completionTrend).toFixed(1) + ' điểm; CLA giữ khối lượng thận trọng thay vì tăng tải.');
  }
  const plannedHours = hours !== null && hours > 0 ? hours * loadFactor : null;
  const selectedMax = priorities[priorities.length - 1].score;
  const weights = priorities.map(item => Math.max(0.5, selectedMax - item.score + 0.5));
  // Optional conversational scenario: shift more of the same recorded weekly
  // study capacity to the lowest-scoring subject; never increase total hours.
  if (options.focusLowestSubject === true && weights.length > 1) weights[0] *= 1.5;
  const weightTotal = weights.reduce((sum, value) => sum + value, 0);
  let allocatedHours = 0;
  const allocation = priorities.map((item, index) => {
    const hoursForSubject = plannedHours === null ? null : index === priorities.length - 1
      ? Math.round((plannedHours - allocatedHours) * 10) / 10
      : Math.round((plannedHours * weights[index] / weightTotal) * 10) / 10;
    if (hoursForSubject !== null) allocatedHours += hoursForSubject;
    return { ...item, hours: hoursForSubject };
  });

  const planLines: string[] = [];
  if (hours !== null && hours > 0 && plannedHours !== null) {
    planLines.push('Quỹ học hiện tại bạn tự báo cáo: ' + hours.toFixed(1) + ' giờ/tuần. CLA đề xuất phân bổ khoảng ' + plannedHours.toFixed(1) + ' giờ/tuần cho nhóm môn ưu tiên' + (loadFactor < 1 ? ' (hệ số điều chỉnh ' + loadFactor.toFixed(2) + ')' : '') + '.');
  } else if (hours === 0) {
    planLines.push('Hồ sơ hiện ghi nhận 0 giờ học/tuần. Mình chưa tự đặt số giờ thay bạn; hãy cập nhật quỹ thời gian học thực tế trong Seed để CLA chia lịch.');
  } else {
    planLines.push('Hồ sơ chưa có số giờ học/tuần đã xác minh, nên mình chỉ xác định thứ tự ưu tiên, chưa tự gán số buổi hoặc thời lượng. Hãy bổ sung thời gian học thực tế trong Seed để nhận lịch phân bổ cụ thể.');
  }

  const adaptation: string[] = [];
  if (completion !== null && completion >= 70) adaptation.push('Tỷ lệ hoàn thành kế hoạch đang ở mức ' + completion.toFixed(0) + '%; trước mắt giữ nhịp hiện tại, chưa tự tăng khối lượng.');
  if (completionTrend !== null && finiteIn(completionTrend, -100, 100) && completionTrend >= 10) adaptation.push('Chuỗi quan sát lịch sử ghi nhận tỷ lệ hoàn thành tăng ' + completionTrend.toFixed(1) + ' điểm; duy trì cách học hiện tại và xác nhận bằng chu kỳ tiếp theo trước khi tăng tải.');
  if (motivation !== null && motivation < 40) adaptation.push('Mức động lực tự báo cáo là ' + motivation.toFixed(0) + '/100; chia mỗi môn thành các đầu việc nhỏ, có điểm kết thúc rõ ràng.');
  if (contextSwitch !== null && contextSwitch >= 50) adaptation.push('Tần suất chuyển ngữ cảnh tự báo cáo là ' + contextSwitch.toFixed(0) + '%; học từng môn trong một phiên riêng, hạn chế đổi môn giữa chừng.');
  if (goalSwitch !== null && goalSwitch >= 3) adaptation.push('Bạn ghi nhận ' + goalSwitch.toFixed(0) + ' lần đổi mục tiêu/tháng; giữ nguyên mục tiêu học trong chu kỳ tuần này và ghi lý do trước khi đổi.');
  if (learningStrategy !== null && learningStrategy < 50) adaptation.push('Mức chiến lược học tập tự báo cáo là ' + learningStrategy.toFixed(0) + '/100; thử một chu trình rõ ràng cho từng phần: tự nhớ lại kiến thức, làm bài theo chủ đề, rồi chữa và ghi lỗi.');
  if (practice !== null && practice > 0) adaptation.push('Bạn đang tự báo cáo ' + practice.toFixed(1) + ' bài thi thử/tuần; kế hoạch giữ mức luyện hiện tại và ưu tiên bài kiểm tra cho ' + priorities[0].subject + ' trước.');
  else if (practice === 0) adaptation.push('Hồ sơ ghi nhận hiện chưa có bài thi thử/tuần; ưu tiên bài tập theo chuyên đề và rà lỗi trước khi thêm đề thi thử toàn diện.');

  const sci = observedCognitive(context?.cognitive, 'SCI');
  const csl = observedCognitive(context?.cognitive, 'CSL');
  const gvi = observedCognitive(context?.cognitive, 'GVI');
  const fri = observedCognitive(context?.cognitive, 'FRI');
  if (sci !== null && sci < 60) adaptation.push('SCI proxy (' + sci + '/100) đang dưới ngưỡng gợi ý thử nghiệm; chia mục tiêu tuần thành 2–3 đầu việc nhỏ và ghi nhận việc hoàn thành.');
  if (csl !== null && csl < 60) adaptation.push('CSL proxy (' + csl + '/100) phản ánh tín hiệu về chiến lược học tập tự báo cáo; thử giữ một khung giờ học ổn định để quan sát khả năng duy trì.');
  if (gvi !== null && gvi >= 60) adaptation.push('GVI proxy (' + gvi + '/100) là tín hiệu thay đổi mục tiêu; ghi lý do trước khi điều chỉnh và tránh đổi trọng tâm liên tục trong tuần.');
  if (fri !== null && fri >= 60) adaptation.push('FRI proxy (' + fri + '/100) là tín hiệu hành vi cần rà soát; không tăng tải chỉ vì muốn học nhanh hơn, hãy kiểm tra lịch học và thời gian nghỉ.');
  if (abandonment !== null && abandonment >= 50) adaptation.push('Vì tỷ lệ bỏ dở nhiệm vụ tương đối cao theo tự báo cáo, mỗi phiên chỉ nên chốt một kết quả nhỏ có thể kiểm tra.');
  if (context?.dynamicState?.scope === 'demo') adaptation.push('Lưu ý: hồ sơ đang ở phạm vi DEMO; kế hoạch chỉ minh họa theo dữ liệu demo, không đại diện cho kết quả học tập thực đã xác minh.');

  const nextStep = practice !== null && practice > 0
    ? 'Dùng một trong các bài luyện hiện có để kiểm tra lại ' + priorities[0].subject + ', rồi so sánh điểm với lần gần nhất.'
    : 'Sau khi ôn xong mỗi phần của ' + priorities[0].subject + ', làm một bài kiểm tra ngắn theo chuyên đề và ghi lại nhóm lỗi.';
  const trendLine = trendText ? '\n\nDiễn biến so với học kỳ có dữ liệu trước: ' + trendText + '.' : '';
  const profileGoal = profile?.targetMajor && profile.targetMajor !== '--'
    ? ' Mục tiêu ngành đã ghi nhận: ' + profile.targetMajor + '; hiện chưa có dữ liệu trọng số môn xét tuyển đã xác minh trong ngữ cảnh này, nên CLA không tự gán độ quan trọng cho môn.'
    : '';
  const dataLimit = 'Chưa có dữ liệu điểm theo chương, dạng bài hoặc câu sai; vì vậy CLA chưa thể chỉ định chính xác chương cần ôn. Hồ sơ cũng chưa có lịch rảnh theo từng ngày/khung giờ, nên kế hoạch chỉ phân bổ quỹ giờ theo môn, chưa tự gán thứ hoặc giờ học. Điểm học kỳ không tự chứng minh nguyên nhân yếu hay dự báo điểm thi.';
  const legacyNote = state.source === 'legacy'
    ? ' Bảng điểm đang lấy từ hồ sơ lịch sử ở chế độ chỉ đọc; hãy chuẩn hóa hồ sơ trong Seed trước khi xem đây là dữ liệu hiện hành.'
    : '';
  const focusScenarioLine = options.focusLowestSubject === true
    ? '\n\nKỊCH BẢN TẬP TRUNG HƠN: Mình hiểu bạn muốn dành thêm trọng tâm cho ' + priorities[0].subject + ' — môn có điểm thấp nhất trong học kỳ mới nhất. ' +
      (plannedHours !== null
        ? 'CLA tăng trọng số phân bổ môn này 1,5 lần trong cùng quỹ ' + plannedHours.toFixed(1) + ' giờ/tuần; thời gian không tự tăng. '
        : 'Chưa có quỹ giờ học/tuần đã xác minh nên chưa thể tính số giờ tăng thêm. ') +
      'Hệ số 1,5 là kịch bản phân bổ thử nghiệm để bạn cân nhắc, không phải hiệu quả can thiệp đã được kiểm định.'
    : '';

  const additionalTimeScenarioLine = dailyIncrease === null
    ? ''
    : '\n\nKỊCH BẢN TĂNG THỜI GIAN: tăng thêm ' + dailyIncrease.toFixed(1) + ' giờ/ngày tương đương +' + weeklyIncrease!.toFixed(1) + ' giờ/tuần.' +
      (hours !== null
        ? ' Nếu quỹ hiện tại là ' + hours.toFixed(1) + ' giờ/tuần, tổng theo giả định sẽ là ' + (hours + weeklyIncrease!).toFixed(1) + ' giờ/tuần.'
        : ' Hồ sơ chưa có quỹ giờ học hiện tại đã xác minh nên chưa thể tính tổng mới.') +
      ((loadFactor < 1 || (completion !== null && completion >= 70) || (abandonment !== null && abandonment >= 50))
        ? ' Dữ liệu thói quen hiện tại có tín hiệu cần thận trọng; không nên tăng ngay toàn bộ mức này. Thử tăng dần 30 phút/ngày trong một tuần, theo dõi mức hoàn thành, khả năng tập trung và thời gian nghỉ.'
        : ' Hãy tăng dần, theo dõi mức hoàn thành, khả năng tập trung và thời gian nghỉ trước khi duy trì toàn bộ mức tăng.') +
      ' Không thể kết luận điểm sẽ tăng bao nhiêu chỉ từ số giờ học; hiệu quả còn phụ thuộc chất lượng học, mức tập trung và khả năng duy trì.';

  return {
    answer: learningQuestionLead(options.question, withTrend) + 'Mình đã đối chiếu bảng điểm đã đồng bộ ở ' + period + '.\n\nMÔN CẦN ƯU TIÊN\n' + scoreList + '. ' + focusAdvice + trendLine + '\n\nKẾ HOẠCH TUẦN ĐƯỢC TÍNH TỪ DỮ LIỆU CỦA BẠN\n' + planLines.join('\n') + '\n' + allocation.map(item => '- ' + item.subject + ': ' + item.score.toFixed(1) + '/10' + (item.change === null ? '' : ' (' + (item.change > 0 ? '+' : '') + item.change.toFixed(1) + ' so với kỳ có dữ liệu trước)') + (item.hours === null ? '' : ' · khoảng ' + hourLabel(item.hours) + ' mỗi tuần')).join('\n') + '\n\nĐIỀU CHỈNH THEO THÓI QUEN ĐÃ GHI NHẬN\n' + ([...loadReasons, ...adaptation].length ? [...loadReasons, ...adaptation].join('\n') : 'Chưa có đủ dữ liệu hành vi để điều chỉnh thêm; kế hoạch hiện chỉ dựa trên bảng điểm.') + '\n\nCÁCH TRIỂN KHAI: ưu tiên môn có điểm thấp nhất trước; với từng môn, ôn phần đã mất điểm, luyện theo chuyên đề và ghi lại lỗi để kiểm tra lại. ' + nextStep + '\n\n' + dataLimit + profileGoal + legacyNote + '\n\nGiờ phân bổ được tính theo khoảng cách điểm giữa các môn trong nhóm ưu tiên; các hệ số điều chỉnh là quy tắc lập kế hoạch thử nghiệm của CLA, không phải kết quả can thiệp đã được kiểm định.' + focusScenarioLine + additionalTimeScenarioLine,
    destination: '/origo/transcript',
    linkLabel: 'Xem bảng điểm chi tiết',
  };
}

export function remoteAdvisorTurns<T extends {remote?:boolean}>(turns:readonly T[]):T[]{
  let start=turns.length;while(start>0&&turns[start-1].remote===true)start--;
  return turns.slice(start);
}
