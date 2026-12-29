import type {BettingState} from './betting.ts'
import type {CardCode} from './cards.ts'
import type {ActionEstimate} from './actionRecommendation.ts'
import type {ExplainableEstimate} from './decisionExplanation.ts'
import {preflopHolding,preflopRaiseTier,preflopPosition} from './preflopPolicy.ts'
import {observedOften,type OpponentContext,type Tendency} from './opponentContext.ts'

/** Optional second sentence from actual first-response predictions. Never
 * equate a configured aggression/fold weight or pooled PFR with fold equity. */
export function preflopVillainAdvice(state:BettingState,hole:CardCode[],choice:ActionEstimate,rows:ExplainableEstimate[],base:string,opponents:OpponentContext){
 const selected=rows.find(r=>r.action===choice.action&&r.risk===choice.risk)
 if(!selected||selected.effectiveSamples<200)return base
 const live=state.players.filter(p=>!p.folded),headsUp=live.length===2
 const tier=preflopHolding(hole).tier,strong=tier==='Premium AA'||tier==='Strong'
 const facing=preflopRaiseTier(state)==='Unraised'?'Raised':'Reraised'
 const supported=(row:ExplainableEstimate,action:'fold'|'call'|'raise',threshold:number)=>row.effectiveSamples>=200?row.responses.filter(r=>opponents[r.id]&&(r.effectiveSamples??0)>=200&&r.reached*r[action]>=threshold).sort((a,b)=>b.reached*b[action]-a.reached*a[action]):[]
 const prediction=(id:number,action:Tendency)=>{
  const o=opponents[id],prior=observedOften(o.preflopFacing?.[facing]?.[action])
  const verb=action==='raise'?'reraise':action
  return prior?o.name+' has often '+(action==='raise'?'reraised':action==='call'?'called':'folded')+' preflop raises in prior hands, and the model expects it again.':'The model expects '+o.name+' to '+verb+' often.'
 }
 const first=base.match(/^.*?[.!?](?:\s|$)/)?.[0].trim()??base
 if(choice.action==='raise'){
  const callers=supported(selected,'call',.60),folders=supported(selected,'fold',.65)
  const unopened=preflopRaiseTier(state)==='Unraised'&&live.every(p=>p.actedAt===undefined)
  const late=live.every(p=>p.id===state.actorId||preflopPosition(state,state.actorId!)>preflopPosition(state,p.id))
  if(!strong&&unopened&&late&&selected.allFold>=.50&&folders.length){
   return 'Raise to steal the blinds while you have position. '+prediction(folders[0].id,'fold')
  }
  const isolated=callers.filter(r=>(r.isolated??0)>=.40).sort((a,b)=>(b.isolated??0)-(a.isolated??0))[0]
  if(!headsUp&&isolated&&(strong||tier==='Playable')){
   return first+' The model often has '+opponents[isolated.id].name+' calling while the rest fold.'
  }
  if(strong&&callers.length){
   const note=prediction(callers[0].id,'call')
   return first+' '+(headsUp&&state.actorId===state.dealerId?'On the button heads-up, '+note.replace(/^The model/,'the model'):note)
  }
 }
 if(choice.action==='call'){
  const potRaise=rows.filter(r=>r.action==='raise').sort((a,b)=>b.risk-a.risk)[0]
  const raiser=potRaise&&supported(potRaise,'raise',.45)[0]
  if(raiser)return (tier==='Low pairs'?'Call to keep the pot small with two low pairs and look for a set.':first)+' The model expects '+opponents[raiser.id].name+' to reraise often against the largest raise.'
 }
 return base
}
