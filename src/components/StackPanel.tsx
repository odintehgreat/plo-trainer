import { DEFAULT_BLINDS,stackFor,effectiveStacks,validChips } from '../engine/stacks'
import { seatName,position,type Scenario } from '../engine/scenario'
export function StackPanel({scenario,selectedId,onChange}:{scenario:Scenario;selectedId:number;onChange:(s:Scenario)=>void}){
 const blinds=scenario.blinds??DEFAULT_BLINDS
 const effective=effectiveStacks(scenario,selectedId)
 return <details className="analysis-section"><summary>Blinds and starting stacks</summary>
 <div className="control-row"><label>Small blind <input type="number" min={0} max={blinds.big} value={blinds.small} onChange={e=>{const n=Number(e.target.value);if(validChips(n)&&n<=blinds.big)onChange({...scenario,blinds:{...blinds,small:n}})}}/></label><label>Big blind <input type="number" min={1} value={blinds.big} onChange={e=>{const n=Number(e.target.value);if(validChips(n)&&n>0)onChange({...scenario,blinds:{big:n,small:Math.min(blinds.small,n)}})}}/></label></div>
 {scenario.seats.map(seat=><label className="range-rule" key={seat.id}>{seatName(scenario,seat.id)} · {position(scenario,seat.id)}<input type="number" min={0} value={stackFor(scenario,seat.id)} onChange={e=>{const n=Number(e.target.value);if(validChips(n))onChange({...scenario,seats:scenario.seats.map(s=>s.id===seat.id?{...s,stack:n}:s)})}}/><span>{(stackFor(scenario,seat.id)/blinds.big).toFixed(1)} BB</span></label>)}
 <strong>Effective stacks vs {seatName(scenario,selectedId)}</strong>{effective.map(s=><p key={s.id}>{seatName(scenario,s.id)}: {s.chips} chips ({(s.chips/blinds.big).toFixed(1)} BB)</p>)}
 <p>Starting stacks before posting blinds. Defaults: 1/2 blinds and 200 chips per seat. The separate betting ledger posts blinds and tracks contributions; legal actions and pot-weighted equity are not yet modeled.</p></details>
}
