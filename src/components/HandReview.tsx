import {useState} from 'react'
import {DecisionCoach} from './DecisionCoach'
import {seatName} from '../engine/scenario'
import {pot} from '../engine/betting'
import {CounterfactualBranch} from './CounterfactualBranch'
import type {Checkpoint} from '../engine/counterfactual'
export type {Checkpoint} from '../engine/counterfactual'
export function HandReview({checkpoints,originalStack}:{checkpoints:Checkpoint[];originalStack:number}){
 const [index,setIndex]=useState(0)
 const [branch,setBranch]=useState(false)
 const c=checkpoints[Math.min(index,checkpoints.length-1)]
 if(!c)return null
 return <details><summary>Review your decisions ({checkpoints.length})</summary><label>Decision <select value={Math.min(index,checkpoints.length-1)} onChange={e=>{setIndex(Number(e.target.value));setBranch(false)}}>{checkpoints.map((p,i)=><option key={i} value={i}>{i+1}. {p.chosen.street} · {p.chosen.action} {p.chosen.amount||''}</option>)}</select></label>
 <p>Board at decision: {c.hand.scenario.board.filter(Boolean).join(' ')||'Preflop'} · Pot {pot(c.hand.betting)}</p><p>Your choice: {c.chosen.action} {c.chosen.amount||''}</p>
 <details><summary>Earlier actions</summary>{c.history.map((m,i)=><p key={i}>{m.street} · {seatName(c.hand.scenario,m.id)} · {m.action} {m.amount||''}</p>)}</details>
 <DecisionCoach key={index} hand={c.hand} history={c.history} style={c.style} overrides={c.overrides}/><p>Compare alternatives using information available at the time. Later cards and actions are excluded from the coach.</p><button type="button" onClick={()=>setBranch(b=>!b)}>{branch?'Close alternative':'Try a different action'}</button>{branch&&<CounterfactualBranch key={index} checkpoint={c} originalStack={originalStack}/>}</details>
}
