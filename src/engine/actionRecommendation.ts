export interface PairedActionGap {action:string;risk:number;gap:number;margin:number}
export interface ActionEstimate {action:string;risk:number;ev:number;margin:number;effectiveSamples:number;paired?:PairedActionGap[]}
export const foldEstimate:ActionEstimate={action:'fold',risk:0,ev:0,margin:0,effectiveSamples:Infinity}
export function actionCandidates<T extends ActionEstimate>(rows:T[]):(T|ActionEstimate)[]{
 return rows.some(r=>r.action==='call')?[...rows,foldEstimate]:rows
}
export function actionGap(a:ActionEstimate,b:ActionEstimate){
 const same=a.action===b.action&&a.risk===b.risk
 if(same)return {gap:0,margin:0,paired:!!a.paired}
 const direct=a.paired?.find(p=>p.action===b.action&&p.risk===b.risk)
 const reverse=b.paired?.find(p=>p.action===a.action&&p.risk===a.risk)
 const pair=direct??(reverse?{...reverse,gap:-reverse.gap}:undefined)
 if(a.paired!==undefined||b.paired!==undefined){
  if(!pair||!Number.isFinite(pair.gap)||!Number.isFinite(pair.margin)||pair.margin<0||Math.abs(pair.gap-(a.ev-b.ev))>1e-8*Math.max(1,Math.abs(a.ev),Math.abs(b.ev)))return null
  return {gap:pair.gap,margin:pair.margin,paired:true}
 }
 // Compatibility for callers that supply only older independent estimates.
 return {gap:a.ev-b.ev,margin:a.margin+b.margin,paired:false}
}
export function recommendAction(rows:ActionEstimate[]){
 const valid=rows.filter(r=>Number.isFinite(r.ev)&&Number.isFinite(r.margin)&&r.margin>=0&&r.effectiveSamples>=200)
 if(!valid.length||valid.length!==rows.length)return null
 const sorted=actionCandidates(valid).sort((a,b)=>b.ev-a.ev)
 const best=sorted[0]
 const paired=rows.some(r=>r.paired!==undefined)
 return sorted.length>1&&sorted.slice(1).every(r=>{
  const comparison=actionGap(best,r)
  return comparison&&(!paired||comparison.paired)&&comparison.gap>comparison.margin
 })?best:null
}
