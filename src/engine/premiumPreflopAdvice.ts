import {actorLegal} from './bots.ts'
import {pot,type BettingState} from './betting.ts'
import {actionCandidates,actionGap,recommendAction,type ActionEstimate} from './actionRecommendation.ts'
import {isDoubleSuitedAces} from './preflopPolicy.ts'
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
