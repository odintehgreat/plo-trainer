export interface ActionEstimate {action:string;risk:number;ev:number;margin:number;effectiveSamples:number}
export function recommendAction(rows:ActionEstimate[]){
 const valid=rows.filter(r=>Number.isFinite(r.ev)&&Number.isFinite(r.margin)&&r.margin>=0&&r.effectiveSamples>=200)
 if(!valid.length||valid.length!==rows.length)return null
 const candidates=valid.some(r=>r.action==='call')?[...valid,{action:'fold',risk:0,ev:0,margin:0,effectiveSamples:Infinity}]:valid
 const sorted=[...candidates].sort((a,b)=>b.ev-a.ev)
 const best=sorted[0]
 return sorted.length>1&&sorted.slice(1).every(r=>best.ev-best.margin>r.ev+r.margin)?best:null
}
