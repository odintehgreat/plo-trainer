import {actionGap,recommendAction,type ActionEstimate} from './actionRecommendation.ts'
import type {HandEvidence} from './responseHandEvidence.ts'
export interface ExplainableEstimate extends ActionEstimate {
 branchEV:{uncontested:number;contested:number;aggression:number}
 futureDelta:number
 allFold:number
 reraise:number
 responses:{id:number;fold:number;call:number;check?:number;raise:number;reached:number;isolated?:number;effectiveSamples?:number;handEvidence?:HandEvidence}[]
}
const labels={uncontested:'Uncontested pots',contested:'Contested showdown',aggression:'Folding to further aggression',future:'Future-street play'} as const
type Driver=keyof typeof labels
export function explainDecision(rows:ExplainableEstimate[]){
 if(!rows.length||rows.some(r=>r.effectiveSamples<200||!Number.isFinite(r.ev)||!Number.isFinite(r.margin)||r.margin<0))return null
 const fold:ExplainableEstimate={action:'fold',risk:0,ev:0,margin:0,effectiveSamples:Infinity,branchEV:{uncontested:0,contested:0,aggression:0},futureDelta:0,allFold:0,reraise:0,responses:[]}
 const candidates=[...rows,...(rows.some(r=>r.action==='call')?[fold]:[])].sort((a,b)=>b.ev-a.ev)
 const [best,other]=candidates
 if(!other)return null
 const value=(r:ExplainableEstimate,k:Driver)=>k==='future'?r.futureDelta:r.branchEV[k]
 const drivers=(Object.keys(labels) as Driver[]).map(key=>({key,label:labels[key],delta:value(best,key)-value(other,key)})).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))
 const separated=!!recommendAction(rows)
 const contrasts=best.action==='fold'||other.action==='fold'?[]:best.responses.flatMap(r=>{
  const q=other.responses.find(x=>x.id===r.id)
  if(!q)return []
  return (['fold','call','check','raise'] as const).map(action=>({id:r.id,action,best:r.reached*(r[action]??0),other:q.reached*(q[action]??0)}))
 }).sort((a,b)=>Math.abs(b.best-b.other)-Math.abs(a.best-a.other))
 return {best,other,separated,gap:best.ev-other.ev,comparison:actionGap(best,other),alternatives:candidates.slice(1).map(row=>({row,comparison:actionGap(best,row)})),drivers,opponent:contrasts.find(c=>Math.abs(c.best-c.other)>=.05)??null}
}
