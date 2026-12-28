import {recommendAction,type ActionEstimate} from './actionRecommendation.ts'
export function decisionFeedback(rows:ActionEstimate[],action:string,risk:number){
 const best=recommendAction(rows)
 if(!best)return null
 const chosen=action==='fold'?{ev:0,margin:0}:rows.find(r=>r.action===action&&r.risk===risk)
 if(!chosen)return null
 return {action,risk,best:best.action,bestRisk:best.risk,gap:Math.max(0,best.ev-chosen.ev),separated:best.ev-best.margin>chosen.ev+chosen.margin}
}
