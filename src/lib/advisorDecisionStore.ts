/** Session-scoped advisor handoff state; no admission catalogue or answer engine imports. */
import { studentDecisionLedger, type DecisionSnapshot, type DecisionInput } from './studentDecisionSnapshot.ts';
import type { ExamProjectionSnapshot } from './examProjectionHandoff.ts';
import type { AdmissionGoal } from './admissionGoalHandoff.ts';
import type { GapSubject } from './goalGapOptimizer.ts';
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
