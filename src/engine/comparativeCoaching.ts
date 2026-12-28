import {recommendAction,type ActionEstimate} from './actionRecommendation.ts'
export function comparativeCoaching(rows:ActionEstimate[]){
 const best=recommendAction(rows)
 if(!best)return null
 const candidates=rows.some(r=>r.action==='call')?[...rows,{action:'fold',risk:0,ev:0,margin:0,effectiveSamples:Infinity}]:rows
 const other=candidates.filter(r=>r.action!==best.action||r.risk!==best.risk).sort((a,b)=>b.ev-a.ev)[0]
 if(!other)return null
 const label=other.action+(['bet','raise'].includes(other.action)?' '+other.risk:'')
 return '+'+(best.ev-other.ev).toFixed(1)+' chips vs '+label
}
