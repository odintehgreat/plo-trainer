import {actorLegal} from './bots.ts'
import {pot,type BettingState} from './betting.ts'
import {actionCandidates,actionGap,recommendAction,type ActionEstimate} from './actionRecommendation.ts'
import {isDoubleSuitedAces,preflopHolding,preflopPosition} from './preflopPolicy.ts'
import type {CardCode} from './cards.ts'

/** Strategy prior for a premium starting hand, separate from the raw EV table.
 * Prefer pot as the conventional sizing when the model cannot resolve sizes.
 * Do not pretend an approximate rollout is a solver. */
export function premiumPreflopPreference(state:BettingState,hole:CardCode[],rows:ActionEstimate[]){
 if(state.street!=='Preflop'||!isDoubleSuitedAces(hole))return null
 const legal=actorLegal(state)
 if(!legal||legal.min===null||legal.max===null||!rows.length)return null
 const valid=(r:ActionEstimate)=>Number.isFinite(r.ev)&&Number.isFinite(r.margin)&&r.margin>=0&&Number.isFinite(r.effectiveSamples)&&r.effectiveSamples>0&&(
  r.action===(legal.check?'check':'call')&&r.risk===legal.call||
  r.action===legal.aggressive&&Number.isSafeInteger(r.risk)&&r.risk>=legal.min!&&r.risk<=legal.max!
 )
 if(!rows.every(valid)||!rows.some(r=>r.action===(legal.check?'check':'call')))return null
 const raises=rows.filter(r=>r.action===legal.aggressive).sort((a,b)=>b.ev-a.ev||b.risk-a.risk)
 if(!raises.length)return null
 const clear=recommendAction(rows),raw=actionCandidates(rows).sort((a,b)=>b.ev-a.ev)[0]
 const hero=state.players.find(p=>p.id===state.actorId)!
 const live=state.players.filter(p=>!p.folded),headsUp=live.length===2,onButton=state.actorId===state.dealerId
 // A deep, already heavily raised multiway pot out of position can be a
 // legitimate exception when the model distinctly prefers a passive line.
 const effective=Math.min(hero.remaining,Math.max(0,...live.filter(p=>p.id!==hero.id).map(p=>p.remaining)))
 const deepMultiway=!headsUp&&!onButton&&state.currentBet>=6*state.bigBlind&&(effective-legal.max)/Math.max(1,pot(state)+2*legal.max)>3
 if(deepMultiway&&clear&&clear.action!==legal.aggressive)return null
 const max=raises.find(r=>r.risk===legal.max),gap=max&&actionGap(raises[0],max)
 const lowSamples=rows.some(r=>r.effectiveSamples<200)
 const choice=max&&(lowSamples||!gap||gap.gap<=gap.margin)?max:raises[0]
 const modelClearlyAgrees=clear?.action===choice.action&&clear.risk===choice.risk
 return {choice,raw,modelClearlyAgrees,modelClearlyDisagrees:!!clear&&!modelClearlyAgrees,lowSamples,headsUp,onButton}
}


/** A narrow starting-hand tie-break, not a solved action chart. Respect clear
 * modeled differences and price; otherwise teach value in position and low-pair
 * pot control. Premium AA keeps its explicit stronger prior. */
export function strategicPreflopPreference(state:BettingState,hole:CardCode[],rows:ActionEstimate[]){
 const premium=premiumPreflopPreference(state,hole,rows)
 if(premium)return {...premium,kind:'premium' as const}
 if(state.street!=='Preflop')return null
 const legal=actorLegal(state)
 if(!legal||legal.max===null||legal.min===null||!rows.length)return null
 if(!rows.every(r=>Number.isFinite(r.ev)&&Number.isFinite(r.margin)&&r.margin>=0&&Number.isFinite(r.effectiveSamples)&&r.effectiveSamples>=20&&(
  r.action===(legal.check?'check':'call')&&r.risk===legal.call||
  r.action===legal.aggressive&&Number.isSafeInteger(r.risk)&&r.risk>=legal.min!&&r.risk<=legal.max!
 )))return null
 const passive=rows.find(r=>r.action===(legal.check?'check':'call'))
 if(!passive||recommendAction(rows))return null
 const raw=actionCandidates(rows).sort((a,b)=>b.ev-a.ev||a.risk-b.risk)[0]
 const holding=preflopHolding(hole).tier,live=state.players.filter(p=>!p.folded)
 const inPosition=live.every(p=>p.id===state.actorId||preflopPosition(state,state.actorId!)>preflopPosition(state,p.id))
 const close=(r:ActionEstimate)=>{const gap=actionGap(raw,r);return raw.ev-r.ev<=Math.max(state.bigBlind,gap?.margin??0)}
 let choice:ActionEstimate|undefined
 if(holding==='Strong'&&state.currentBet<=state.bigBlind&&inPosition&&raw.action!==legal.aggressive&&raw.action!=='fold'){
  const raises=rows.filter(r=>r.action===legal.aggressive&&r.ev>=0&&close(r)).sort((a,b)=>b.ev-a.ev||b.risk-a.risk)
  const max=raises.find(r=>r.risk===legal.max),gap=max&&actionGap(raises[0],max)
  choice=max&&gap&&gap.gap<=gap.margin?max:raises[0]
 }
 if(holding==='Low pairs'&&raw.action===legal.aggressive&&state.currentBet<=state.bigBlind&&legal.call/Math.max(1,pot(state)+legal.call)<=.25&&passive.ev>=0&&close(passive))choice=passive
 if(!choice)return null
 return {choice,raw,modelClearlyAgrees:false,modelClearlyDisagrees:false,lowSamples:rows.some(r=>r.effectiveSamples<200),kind:'class' as const}
}
