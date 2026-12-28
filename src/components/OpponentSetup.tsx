import {botProfiles,botStyles,profileFor,type BotStyle,type BotOverrides} from '../engine/bots'
import {seatName,type Scenario} from '../engine/scenario'
export function OpponentSetup({scenario,style,overrides,onChange,disabled}:{scenario:Scenario;style:BotStyle;overrides:BotOverrides;onChange:(v:BotOverrides)=>void;disabled:boolean}){
 return <details><summary>Individual opponents</summary>{scenario.seats.filter(s=>s.id!==scenario.heroId).map(s=>{
 const p=profileFor(style,overrides,s.id)
 const targets=p.targets??{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45}
 return <fieldset key={s.id} disabled={disabled}><legend>{seatName(scenario,s.id)}</legend><select aria-label="Opponent preset" value="" onChange={e=>{if(e.target.value)onChange({...overrides,[s.id]:{...botProfiles[e.target.value as BotStyle]}})}}><option value="">Choose archetype</option>{botStyles.map(v=><option key={v}>{v}</option>)}</select>
 <p>Statistical targets (calibration pending; do not yet change bot behavior)</p>{(['vpip','pfr','threeBet','flopCbet','foldFlopCbet'] as const).map(key=><label key={key}>{{vpip:'VPIP',pfr:'PFR',threeBet:'3-bet',flopCbet:'Flop c-bet',foldFlopCbet:'Fold to flop c-bet'}[key]} % <input type="number" min={0} max={key==='pfr'?targets.vpip:100} value={targets[key]} onChange={e=>{const n=Math.max(0,Math.min(100,Number(e.target.value)));const next={...targets,[key]:n};next.pfr=Math.min(next.pfr,next.vpip);onChange({...overrides,[s.id]:{...p,targets:next}})}}/></label>)}<p>Advanced internal policy weights</p><label>Aggression weight {Math.round(p.aggression*100)}% <input type="range" min={0} max={100} value={Math.round(p.aggression*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,aggression:Number(e.target.value)/100}})}/></label>
 <label>Fold weight {Math.round(p.fold*100)}% <input type="range" min={0} max={100} value={Math.round(p.fold*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,fold:Number(e.target.value)/100}})}/></label>
 <button type="button" onClick={()=>{const next={...overrides};delete next[s.id];onChange(next)}}>Use table default</button></fieldset>
 })}<p>These are policy parameters, not observed action frequencies. Changes apply to new hands.</p></details>
}
