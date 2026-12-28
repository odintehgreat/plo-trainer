import type {ActionEstimate} from '../engine/actionRecommendation'
import {SidePotCoach} from './SidePotCoach'
import {ResponseCoach} from './ResponseCoach'
import {useState} from 'react'
import {AggressionCoach} from './AggressionCoach'
import {lineEvidence} from '../engine/inference'
import {type BotStyle,type BotMove,type BotOverrides} from '../engine/bots'
import {useEquity} from '../hooks/useEquity'
import {publicEquityScenario,publicActionInference,callEV} from '../engine/coaching'
import {actorLegal,profileFor} from '../engine/bots'
import {pot} from '../engine/betting'
import type {ManualHand} from '../engine/manualHand'
export function DecisionCoach({hand,style,history,overrides,amount,onEstimates}:{hand:ManualHand;style:BotStyle;history:BotMove[];overrides:BotOverrides;amount?:number;onEstimates?:(rows:ActionEstimate[])=>void}){
 const id=hand.scenario.heroId
 const [infer,setInfer]=useState(true)
 const scenario=publicEquityScenario(hand,id)
 const evidence=publicActionInference(hand,scenario,history)
 const observed=[...evidence.live,...evidence.folded].reduce((n,line)=>n+line.length,0)
 const conditioned=infer&&observed>0
 const calculation=useEquity(scenario,conditioned?10000:5000,conditioned?evidence:undefined)
 const legal=actorLegal(hand.betting)
 const equity=calculation.result?.equity.players[scenario.seats.findIndex(s=>s.id===id)]?.equity
 const call=legal?.call??0
 const hero=hand.betting.players.find(p=>p.id===id)!
 const capped=hand.betting.players.some(p=>p.total>hero.total+call)
 const ev=equity===undefined?undefined:callEV(equity,pot(hand.betting),call)
 const ess=calculation.result?.effectiveSamples
 const weak=ess!==undefined&&ess<200
 const uncertainty=calculation.result?.equity.exact?0:Math.sqrt(Math.log(40)/(2*Math.max(1,ess??calculation.result?.equity.runouts??5000)))
 const margin=uncertainty*(pot(hand.betting)+call)
 return <section className="analysis-section" aria-label="Decision coach"><details className="coach-options"><summary>Model settings</summary><label><input type="checkbox" checked={infer} onChange={e=>setInfer(e.target.checked)}/> Condition equity on observed bot actions</label></details>
 {calculation.error?<p role="alert">{calculation.error} <button onClick={calculation.restart}>Retry</button></p>:equity===undefined?<p>Estimating equity against unknown hands…</p>:<><p>Equity: <strong>{(equity*100).toFixed(1)}%</strong></p>{ess!==undefined&&<details><summary>{weak?'Low confidence · ':''}Samples {Math.round(ess).toLocaleString()}</summary><p>{Math.round(ess)} effective / {calculation.result?.equity.runouts} proposals. Approximate sampling margin.</p></details>}
 {call>0&&ev!==undefined&&!capped?<><p>Call EV: {ev.toFixed(2)} chips · Fold EV: 0 (from this decision onward)</p><p><strong>{weak?'Range estimate is too noisy to favor an action.':ev>margin?'Call is favored in this simplified model.':ev< -margin?'Fold is favored in this simplified model.':'Call and fold are close within the estimated sampling margin.'}</strong></p></>:call>0?<p>Side-pot eligibility differs; whole-pot call EV is not reliable here.</p>:null}
 {call>0&&<details><summary>Side-pot analysis</summary><SidePotCoach key={JSON.stringify([hand.betting,scenario,history,infer])} hand={hand} history={history} infer={infer}/></details>}
 {<ResponseCoach key={JSON.stringify([hand.betting,scenario,history,infer,style,overrides])} hand={hand} style={style} overrides={overrides} history={history} infer={infer} amount={amount} onEstimates={onEstimates}/>}
 {!weak&&<details><summary>EV sensitivity</summary><AggressionCoach hand={hand} equity={equity} style={style} overrides={overrides}/></details>}
 </>}

 <details><summary>Opponent line interpretation by street</summary>{scenario.seats.filter(s=>s.id!==id).map(s=><section key={s.id}><strong>Seat {s.id}</strong>{lineEvidence(history.filter(m=>m.id===s.id),profileFor(style,overrides,s.id)).map((e,i)=><p key={i}>{e.street} {e.action} · {e.texture} · relative support: value {e.value.toFixed(2)}, draw {e.draw.toFixed(2)}, bluff {e.bluff.toFixed(2)}</p>)}</section>)}<p>Narrative scores are separate from the bot-likelihood equity calculation, not probabilities. Draws on the river refer to earlier missed draws.</p></details>
 <details><summary>Model assumptions</summary><p>Assumptions: only your cards and public board are known; uniform deals are reweighted using each bot’s actual simulated action probabilities and action-time board, including folded seats as hidden dead cards. The model describes these bots, not calibrated real opponents. Call EV assumes no further contributions, full equity realization and eligibility for the entire pot. This is a baseline, not optimal strategy.</p></details></section>
}
