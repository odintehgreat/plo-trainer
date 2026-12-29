import {projectCall} from '../engine/callProjection'
import {pokerAdvice} from '../engine/pokerAdvice'
import type {ExplainableEstimate} from '../engine/decisionExplanation'
import type {ManualHand} from '../engine/manualHand'
import {useChipDisplay} from './ChipDisplayContext'

import type {OpponentContext} from '../engine/opponentContext'
export function PokerRecommendation({hand,rows,equity,amount,onChooseSize,onRefine,deep,opponents}:{opponents?:OpponentContext;hand:ManualHand;rows:ExplainableEstimate[];equity?:number;amount?:number;onChooseSize?:(n:number)=>void;onRefine:()=>void;deep:boolean}){
 const {format,unit}=useChipDisplay(hand.betting.bigBlind)
 const money=(n:number)=>format(n)+(unit==='chips'?(n===1?' chip':' chips'):'')
 const hole=hand.scenario.seats.find(s=>s.id===hand.scenario.heroId)!.cards.filter(c=>c!==null)
 const board=hand.scenario.board.filter(c=>c!==null)
 const advice=pokerAdvice(hand.betting,hole,board,rows,equity,opponents)
 const projection=advice?.choice.action==='call'?projectCall(hand.betting):null
 return <section className={'poker-recommendation'+(advice?.confidence==='favored'?' poker-advice-favored':'')} aria-label="Coach recommendation" aria-live="polite">
  {!advice?<><h4>No reliable preference yet</h4><p>There isn't enough reliable information to pick one action.</p>{!deep&&<button type="button" onClick={onRefine}>Refine estimate</button>}</>:<>
   <small>{advice.confidence==='favored'?'Suggested play':advice.confidence==='strategy'?'Preflop strategy':'Tentative preference'}</small>
   <h4 data-coach-action={advice.choice.action} data-coach-risk={advice.choice.risk}>{advice.title}</h4>
   {advice.choice.action==='call'?<small>{money(advice.choice.risk)}</small>:advice.streetTotal!==undefined&&<small>{advice.choice.action==='raise'?'Raise to ':''}{money(advice.streetTotal)}</small>}
   <p>{advice.reason}</p>
   {!!projection?.ineligibleTotal&&<small>Only {money(projection.eligibleTotal)} of the projected pot is eligible for you to win.</small>}
   {advice.modelNote&&<p className="coach-uncertainty">{advice.modelNote}</p>}
   {advice.confidence==='tentative'&&<p className="coach-uncertainty">{advice.lowSamples?'Small sample; treat this as a tentative idea.':'The model cannot clearly separate the choices. Treat this as a lean.'}</p>}
   {advice.confidence!=='favored'&&!deep&&<button type="button" onClick={onRefine}>Refine estimate</button>}
   {onChooseSize&&advice.streetTotal!==undefined&&advice.choice.risk!==amount&&<button type="button" onClick={()=>onChooseSize(advice.choice.risk)}>Set suggested size</button>}
  </>}
  <small className="coach-model-note">Model-based advice, not a guaranteed best play.</small>
 </section>
}
