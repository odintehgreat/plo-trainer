import type {ResponseRow,PredictionSettings} from '../engine/predictionCalibration'
import {SidePotCoach} from './SidePotCoach'
import {ResponseCoach} from './ResponseCoach'
import {useMemo,useState} from 'react'
import {AggressionCoach} from './AggressionCoach'
import {lineEvidence} from '../engine/inference'
import {type BotStyle,type BotMove,type BotOverrides} from '../engine/bots'
import {useEquity} from '../hooks/useEquity'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import {actorLegal,profileFor,opponentPrompt} from '../engine/bots'
import {stackPotRatios} from '../engine/chipDisplay'
import {seatName} from '../engine/scenario'
import {useChipDisplay} from './ChipDisplayContext'
import type {ManualHand} from '../engine/manualHand'
import type {ArchivedHand} from '../engine/sessionArchive'
import {opponentContext} from '../engine/opponentContext'
export function DecisionCoach({hand,style,history,overrides,amount,onEstimates,responseFocusId,onResponseFocus,onChooseSize,pastHands}:{pastHands?:ArchivedHand[];hand:ManualHand;style:BotStyle;history:BotMove[];overrides:BotOverrides;amount?:number;onEstimates?:(rows:ResponseRow[],settings?:PredictionSettings)=>void;responseFocusId?:number|null;onResponseFocus?:(id:number|null)=>void;onChooseSize?:(n:number)=>void}){
 const opponents=useMemo(()=>opponentContext(hand.betting,hand.scenario,style,overrides,pastHands),[hand.betting,hand.scenario,style,overrides,pastHands])
 const id=hand.scenario.heroId
 const {amount:chipAmount}=useChipDisplay(hand.betting.bigBlind)
 const ratios=stackPotRatios(hand.betting,id)
 const [infer,setInfer]=useState(true)
 const scenario=publicEquityScenario(hand,id)
 const evidence=publicActionInference(hand,scenario,history)
 const observed=[...evidence.live,...evidence.folded].reduce((n,line)=>n+line.length,0)
 const conditioned=infer&&observed>0
 const calculation=useEquity(scenario,conditioned?10000:5000,conditioned?evidence:undefined)
 const legal=actorLegal(hand.betting)
 const equity=calculation.result?.equity.players[scenario.seats.findIndex(s=>s.id===id)]?.equity
 const call=legal?.call??0
 const ess=calculation.result?.effectiveSamples
 const weak=ess!==undefined&&ess<200
 const lastOpponent=history.filter(m=>m.id!==id&&m.street===hand.betting.street).at(-1)
 return <section className="analysis-section decision-coach" aria-label="Decision coach">
 <ResponseCoach opponents={opponents} responseFocusId={responseFocusId} onResponseFocus={onResponseFocus} onChooseSize={onChooseSize} key={JSON.stringify([hand.betting,scenario,history,infer,style,overrides])} hand={hand} style={style} overrides={overrides} history={history} infer={infer} amount={amount} equity={weak?undefined:equity} onEstimates={onEstimates}>
 <details className="coach-options"><summary>Model settings</summary><label><input type="checkbox" checked={infer} onChange={e=>{onEstimates?.([]);setInfer(e.target.checked)}}/> Condition equity on observed bot actions</label></details>
 {ratios.length>0&&<details className="spr-context"><summary>Effective stack-to-pot ratio (SPR)</summary><p>Remaining effective stack ÷ current total pot (including current wagers). Varies by opponent; excludes folded and all-in seats.</p>{ratios.map(r=><p key={r.id}>{seatName(hand.scenario,r.id)}: {chipAmount(r.effective)} effective · SPR {r.spr.toFixed(2)}</p>)}</details>}
 {call>0&&<SidePotCoach key={JSON.stringify([hand.betting,scenario,history,infer])} hand={hand} history={history} infer={infer}/>}
 {calculation.error?<p role="alert">{calculation.error} <button onClick={calculation.restart}>Retry equity estimate</button></p>:equity===undefined?<p>Estimating equity against unknown hands…</p>:<><p>Whole-field showdown equity: <strong>{(equity*100).toFixed(1)}%</strong></p>{ess!==undefined&&<details><summary>{weak?'Low confidence · ':''}Samples {Math.round(ess).toLocaleString()}</summary><p>{Math.round(ess)} effective / {calculation.result?.equity.runouts} proposals. Approximate sampling margin.</p></details>}
 {!weak&&<details><summary>EV sensitivity</summary><AggressionCoach hand={hand} equity={equity} style={style} overrides={overrides}/></details>}
 </>}
 <details><summary>Opponent line interpretation by street</summary>{lastOpponent&&<p><strong>Think about {seatName(hand.scenario,lastOpponent.id)}’s {lastOpponent.action}:</strong> {opponentPrompt(lastOpponent)}</p>}{scenario.seats.filter(s=>s.id!==id).map(s=><section key={s.id}><strong>{seatName(hand.scenario,s.id)}</strong>{lineEvidence(history.filter(m=>m.id===s.id),profileFor(style,overrides,s.id)).map((e,i)=><p key={i}>{e.street} {e.action} · {e.texture} · relative support: value {e.value.toFixed(2)}, draw {e.draw.toFixed(2)}, bluff {e.bluff.toFixed(2)}</p>)}</section>)}<p>Narrative scores are separate from the bot-likelihood equity calculation, not probabilities. Draws on the river refer to earlier missed draws.</p></details>
 <details><summary>Model assumptions</summary><p>Assumptions: only your cards and public board are known; uniform deals are reweighted using each bot’s actual simulated action probabilities and action-time board, including folded seats as hidden dead cards. The model describes these bots, not calibrated real opponents. The pot-aware call estimate assumes outstanding bets are matched and no future betting; the separate response model accounts for modeled subsequent actions. Whole-field equity is not the same as expected share across eligible pots. This is a baseline, not optimal strategy.</p></details>
 </ResponseCoach></section>
}
