import {useState} from 'react'
import {AggressionCoach} from './AggressionCoach'
import {inferredRange,lineEvidence} from '../engine/inference'
import {type BotStyle,type BotMove,type BotOverrides} from '../engine/bots'
import {useEquity} from '../hooks/useEquity'
import {publicEquityScenario,callEV} from '../engine/coaching'
import {actorLegal,profileFor} from '../engine/bots'
import {pot} from '../engine/betting'
import type {ManualHand} from '../engine/manualHand'
export function DecisionCoach({hand,style,history,overrides}:{hand:ManualHand;style:BotStyle;history:BotMove[];overrides:BotOverrides}){
 const id=hand.scenario.heroId
 const [infer,setInfer]=useState(false)
 const scenario=publicEquityScenario(hand,id)
 if(infer)scenario.seats=scenario.seats.map(s=>s.id===id?s:{...s,range:inferredRange(style,history.filter(m=>m.id===s.id),overrides[s.id])})
 const calculation=useEquity(scenario,5000)
 const legal=actorLegal(hand.betting)
 const equity=calculation.result?.equity.players[scenario.seats.findIndex(s=>s.id===id)]?.equity
 const call=legal?.call??0
 const hero=hand.betting.players.find(p=>p.id===id)!
 const capped=hand.betting.players.some(p=>p.total>hero.total+call)
 const ev=equity===undefined?undefined:callEV(equity,pot(hand.betting),call)
 const uncertainty=calculation.result?.equity.exact?0:Math.sqrt(Math.log(40)/(2*(calculation.result?.equity.runouts??5000)))
 const margin=uncertainty*(pot(hand.betting)+call)
 return <section className="analysis-section" aria-label="Decision coach"><h3>Decision coach</h3><label><input type="checkbox" checked={infer} onChange={e=>setInfer(e.target.checked)}/> Use illustrative action-weighted ranges</label>
 {calculation.error?<p role="alert">{calculation.error} <button onClick={calculation.restart}>Retry</button></p>:equity===undefined?<p>Estimating equity against unknown hands…</p>:<><p>Estimated showdown equity: <strong>{(equity*100).toFixed(1)}%</strong> · {infer?'heuristic action-weighted ranges':'uniform random live opponents'}</p>
 {call>0&&ev!==undefined&&!capped?<><p>Call EV: {ev.toFixed(2)} chips · Fold EV: 0 (from this decision onward)</p><p><strong>{ev>margin?'Call is favored in this simplified model.':ev< -margin?'Fold is favored in this simplified model.':'Call and fold are close within sampling uncertainty.'}</strong> What stronger or weaker hands would an opponent take this line with?</p></>:call>0?<p>Side-pot eligibility differs; whole-pot call EV is not reliable here.</p>:<p>Checking costs nothing. Consider betting for value or to deny equity, but ask which worse hands call and which better hands fold. Compare hypothetical bet sizes below.</p>}
 <AggressionCoach hand={hand} equity={equity} style={style} overrides={overrides}/>
 </>}
 {infer&&<details><summary>Inferred class weights (additive)</summary>{scenario.seats.filter(s=>s.id!==id).map(s=><p key={s.id}>Seat {s.id}: {s.range?.map(r=>r.handClass+' '+r.weight).join(' · ')}</p>)}</details>}
 <details><summary>Opponent line interpretation by street</summary>{scenario.seats.filter(s=>s.id!==id).map(s=><section key={s.id}><strong>Seat {s.id}</strong>{lineEvidence(history.filter(m=>m.id===s.id),profileFor(style,overrides,s.id)).map((e,i)=><p key={i}>{e.street} {e.action} · {e.texture} · relative support: value {e.value.toFixed(2)}, draw {e.draw.toFixed(2)}, bluff {e.bluff.toFixed(2)}</p>)}</section>)}<p>Illustrative narrative scores, not probabilities or board-conditioned equity weights. Draws on the river refer to earlier missed draws.</p></details>
 <p>Assumptions: only your cards and public board are known; opponents are uniform by default; optional range weights use archetype and public action history, not calibrated probabilities. Call EV assumes no further contributions, full equity realization and eligibility for the entire pot. This is a baseline, not optimal strategy.</p></section>
}
