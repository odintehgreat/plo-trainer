import type {BettingState} from './betting.ts'
import type {CardCode} from './cards.ts'
import {actionGap,actionCandidates,recommendAction,type ActionEstimate} from './actionRecommendation.ts'
import type {ExplainableEstimate} from './decisionExplanation.ts'
import type {OpponentContext} from './opponentContext.ts'
import {actorLegal} from './bots.ts'
import {preflopHolding,preflopPosition,preflopRaiseTier} from './preflopPolicy.ts'
import {isPressureProfile} from './regPolicy.ts'

/** Public, joint first-aggression evidence, not a sum of independent player
 * percentages. A profile alone does not prove a high frequency in this spot. */
export function lateOpenPressure(state:BettingState,hole:CardCode[],rows:ExplainableEstimate[],opponents:OpponentContext){
 const legal=actorLegal(state)
 if(!legal||state.street!=='Preflop'||state.actorId===null||legal.max===null||preflopRaiseTier(state)!=='Unraised'||preflopPosition(state,state.actorId)<.7)return null
 const tier=preflopHolding(hole).tier
 if(tier==='Strong'||tier==='Premium AA')return null
 const raise=rows.find(r=>r.action==='raise'&&r.risk===legal.max)
 if(!raise||raise.effectiveSamples<200||raise.reraise<.30)return null
 const aggressive=raise.responses.filter(r=>opponents[r.id]&&isPressureProfile(opponents[r.id].profile)&&(r.effectiveSamples??0)>=200&&r.reached*r.raise>=.075)
 if(aggressive.length<2)return null
 return {raise,aggressive,reason:'Multiple aggressive players can reraise here. Tighten marginal late-position opens and save the bigger pots for stronger hands.'}
}
/** Conservative tie-break only when the model cannot distinguish folding
 * or taking a free check from a speculative open. Never override a clear
 * modeled winner or premium/strong value hand. */
export function pressurePreference(state:BettingState,hole:CardCode[],rows:ExplainableEstimate[],opponents:OpponentContext):{choice:ActionEstimate;reason:string}|null{
 const spot=lateOpenPressure(state,hole,rows,opponents),legal=actorLegal(state)
 if(!spot||!legal||recommendAction(rows)||rows.some(r=>r.effectiveSamples<200))return null
 const raw=actionCandidates(rows).sort((a,b)=>b.ev-a.ev)[0]
 if(raw.action!=='raise')return null
 const choice=legal.check?rows.find(r=>r.action==='check'):actionCandidates(rows).find(r=>r.action==='fold')
 if(!choice)return null
 const gap=actionGap(raw,choice)
 if(!gap||gap.gap>gap.margin)return null
 return {choice,reason:spot.reason}
}
