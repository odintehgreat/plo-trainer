import {PredictionReview} from './PredictionCalibration'
import type {BotMove} from '../engine/bots'
import {PracticeTable} from './PracticeTable'
import {useState} from 'react'
import {DecisionCoach} from './DecisionCoach'
import {seatName} from '../engine/scenario'
import {pot} from '../engine/betting'
import {CounterfactualBranch} from './CounterfactualBranch'
import type {Checkpoint} from '../engine/counterfactual'
export type {Checkpoint} from '../engine/counterfactual'
export function HandReview({checkpoints,originalStack,history,onOpen}:{checkpoints:Checkpoint[];originalStack:number;history?:BotMove[];onOpen?:(open:boolean)=>void}){
 const [index,setIndex]=useState(0)
 const [branch,setBranch]=useState(false)
 const [open,setOpen]=useState(false)
 const c=checkpoints[Math.min(index,checkpoints.length-1)]
 if(!c)return null
 return <details onToggle={e=>{setOpen(e.currentTarget.open);onOpen?.(e.currentTarget.open)}}><summary>Review your decisions ({checkpoints.length})</summary>{open&&<><label>Decision <select value={Math.min(index,checkpoints.length-1)} onChange={e=>{setIndex(Number(e.target.value));setBranch(false)}}>{checkpoints.map((p,i)=><option key={i} value={i}>{i+1}. {p.chosen.street} · {p.chosen.action} {p.chosen.amount||''}</option>)}</select></label>
 <div className="control-row"><button type="button" disabled={index===0} onClick={()=>{setIndex(i=>i-1);setBranch(false)}}>Previous decision</button><button type="button" disabled={index>=checkpoints.length-1} onClick={()=>{setIndex(i=>i+1);setBranch(false)}}>Next decision</button></div><PracticeTable key={index} hand={c.hand} history={c.history} manual={false} focusId={c.history.filter(m=>m.id!==c.hand.scenario.heroId).at(-1)?.id}/><p>Board at decision: {c.hand.scenario.board.filter(Boolean).join(' ')||'Preflop'} · Pot {pot(c.hand.betting)}</p><p>Your choice: {c.chosen.action} {c.chosen.amount||''}</p>
 <details><summary>Earlier actions</summary>{c.history.map((m,i)=><p key={i}>{m.street} · {seatName(c.hand.scenario,m.id)} · {m.action} {m.amount||''}</p>)}</details>
 {history&&<PredictionReview checkpoint={c} history={history}/>}<DecisionCoach key={index} hand={c.hand} history={c.history} style={c.style} overrides={c.overrides}/><p>Compare alternatives using information available at the time. Later cards and actions are excluded from the coach.</p><button type="button" onClick={()=>setBranch(b=>!b)}>{branch?'Close alternative':'Try a different action'}</button>{branch&&<CounterfactualBranch key={index} checkpoint={c} originalStack={originalStack}/>}</>}</details>
}
