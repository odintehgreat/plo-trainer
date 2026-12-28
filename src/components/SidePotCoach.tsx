import {useState} from 'react'
import {callSettlementEV} from '../engine/callSettlementEV'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import type {ManualHand} from '../engine/manualHand'
import type {BotMove} from '../engine/bots'
export function SidePotCoach({hand,history,infer}:{hand:ManualHand;history:BotMove[];infer:boolean}){
 const [result,setResult]=useState<ReturnType<typeof callSettlementEV>|null>(null)
 const [error,setError]=useState('')
 return <section><h4>Pot-aware call estimate</h4><p>Assumes other live players match the current wager as far as their stacks allow, then no further betting. This is a scenario, not a prediction of future actions.</p><button type="button" onClick={()=>{try{const view=publicEquityScenario(hand,hand.scenario.heroId),e=publicActionInference(hand,view,infer?history:[]);setResult(callSettlementEV(view,hand.betting,e));setError('')}catch(e){setError(String(e))}}}>Estimate call EV by eligible pots</button>{error&&<p role="alert">{error}</p>}{result&&<><p>Call EV {result.ev.toFixed(2)} chips · approximate sampling margin ±{result.margin.toFixed(2)} · effective samples {Math.round(result.ess)}</p><p>{result.ess<200?'Too few effective samples for guidance.':result.ev>result.margin?'Call favored under these assumptions.':result.ev< -result.margin?'Fold favored under these assumptions.':'Close or uncertain under these assumptions.'}</p>{result.eligible.map((p,i)=><p key={i}>Eligible pot tier {i+1}: {p.amount} chips · {p.eligible.length} eligible players</p>)}</>}</section>
}
