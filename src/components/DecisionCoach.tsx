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
export function DecisionCoach({hand,style,history,overrides,amount}:{hand:ManualHand;style:BotStyle;history:BotMove[];overrides:BotOverrides;amount?:number}){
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
 return <section className="analysis-section" aria-label="Decision coach"><h3>Decision coach</h3><label><input type="checkbox" checked={infer} onChange={e=>setInfer(e.target.checked)}/> Condition equity on observed bot actions</label>
 {calculation.error?<p role="alert">{calculation.error} <button onClick={calculation.restart}>Retry</button></p>:equity===undefined?<p>Estimating equity against unknown hands…</p>:<><p>Estimated showdown equity: <strong>{(equity*100).toFixed(1)}%</strong> · {conditioned?'board-conditioned bot model':'uniform random live opponents'}</p>{ess!==undefined&&<p>Effective sample size: {Math.round(ess).toLocaleString()} / {calculation.result?.equity.runouts.toLocaleString()} proposals. {weak?'Too few effective samples for reliable action guidance.':'Sampling margin is approximate, not a confidence guarantee.'}</p>}
 {call>0&&ev!==undefined&&!capped?<><p>Call EV: {ev.toFixed(2)} chips · Fold EV: 0 (from this decision onward)</p><p><strong>{weak?'Range estimate is too noisy to favor an action.':ev>margin?'Call is favored in this simplified model.':ev< -margin?'Fold is favored in this simplified model.':'Call and fold are close within the estimated sampling margin.'}</strong> What stronger or weaker hands would an opponent take this line with?</p></>:call>0?<p>Side-pot eligibility differs; whole-pot call EV is not reliable here.</p>:<p>Checking costs nothing. Consider betting for value or to deny equity, but ask which worse hands call and which better hands fold. {!weak&&'Compare hypothetical bet sizes below.'}</p>}
 {call>0&&<SidePotCoach key={JSON.stringify([hand.betting,scenario,history,infer])} hand={hand} history={history} infer={infer}/>}
 {<ResponseCoach key={JSON.stringify([hand.betting,scenario,history,infer,style,overrides])} hand={hand} style={style} overrides={overrides} history={history} infer={infer} amount={amount}/>}
 {!weak&&<AggressionCoach hand={hand} equity={equity} style={style} overrides={overrides}/>}
 </>}
 {infer&&<p>{observed?observed+' recorded bot actions update the relative likelihood of candidate hands on their original boards.':'No modeled bot actions yet; using uniform equity.'} Human actions have no modeled likelihood.</p>}
 <details><summary>Opponent line interpretation by street</summary>{scenario.seats.filter(s=>s.id!==id).map(s=><section key={s.id}><strong>Seat {s.id}</strong>{lineEvidence(history.filter(m=>m.id===s.id),profileFor(style,overrides,s.id)).map((e,i)=><p key={i}>{e.street} {e.action} · {e.texture} · relative support: value {e.value.toFixed(2)}, draw {e.draw.toFixed(2)}, bluff {e.bluff.toFixed(2)}</p>)}</section>)}<p>Narrative scores are separate from the bot-likelihood equity calculation, not probabilities. Draws on the river refer to earlier missed draws.</p></details>
 <p>Assumptions: only your cards and public board are known; uniform deals are reweighted using each bot’s actual simulated action probabilities and action-time board, including folded seats as hidden dead cards. The model describes these bots, not calibrated real opponents. Call EV assumes no further contributions, full equity realization and eligibility for the entire pot. This is a baseline, not optimal strategy.</p></section>
}
