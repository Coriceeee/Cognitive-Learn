import {exploreCareer,type InterestRatings} from './careerExploration.ts';
import type {SchoolEvidence} from './atlasPersonalMatching.ts';
export type ExplorationResult=ReturnType<typeof exploreCareer>;
type Row=ExplorationResult['rows'][number];
export type ScoreBand={rank:number;score:number;rows:Row[]};
/** Competition ranks preserve every tie, including the Top-3 boundary. */
export function careerScoreBands(result:ExplorationResult):ScoreBand[]{
 const eligible=result.rows.filter(r=>r.preferenceIndex!==null&&Number.isFinite(r.preferenceIndex));
 if(result.weight===null||eligible.length<2)return [];
 const ordered=[...eligible].sort((a,b)=>b.preferenceIndex!-a.preferenceIndex!);
 const bands:ScoreBand[]=[];
 for(let i=0;i<ordered.length;i++){
  const row=ordered[i],score=row.preferenceIndex!,last=bands[bands.length-1];
  if(last&&last.score===score)last.rows.push(row);
  else bands.push({rank:i+1,score,rows:[row]});
 }
 return bands;
}
export function compareCareerWeights(ratings:InterestRatings,evidence:SchoolEvidence|null,baseline:ExplorationResult,alternative:number){
 if(baseline.weight===null||!Number.isInteger(alternative)||alternative<0||alternative>100)return null;
 const changed=exploreCareer(ratings,evidence,alternative);
 const before=careerScoreBands(baseline),after=careerScoreBands(changed);
 const top=(bands:ScoreBand[])=>bands.filter(b=>b.rank<=3).flatMap(b=>b.rows.map(r=>r.id)).sort();
 return {before,after,topThreeMembershipChanged:JSON.stringify(top(before))!==JSON.stringify(top(after)),rows:changed.rows.map(r=>{const previous=baseline.rows.find(x=>x.id===r.id)?.preferenceIndex??null;return {id:r.id,label:r.label,before:previous,after:r.preferenceIndex,delta:previous===null||r.preferenceIndex===null?null:Math.round((r.preferenceIndex-previous)*100)/100};})};
}
