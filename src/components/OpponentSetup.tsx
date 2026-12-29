import {SizingSummary} from './SizingSummary'
import type {SizingRows} from '../engine/sizingStats'
import {CalibrationPanel} from './CalibrationPanel'
import {botProfiles,botStyles,profileFor,type BotStyle,type BotOverrides} from '../engine/bots'
import {seatName,type Scenario} from '../engine/scenario'
export function OpponentSetup({scenario,style,overrides,onChange,disabled,sizing}:{scenario:Scenario;style:BotStyle;overrides:BotOverrides;onChange:(v:BotOverrides)=>void;disabled:boolean;sizing:SizingRows}){
 return <details><summary>Individual opponents</summary>{scenario.seats.filter(s=>s.id!==scenario.heroId).map(s=>{
 const p=profileFor(style,overrides,s.id)
 const targets=p.targets??{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45}
 return <fieldset key={s.id} disabled={disabled}><legend>{seatName(scenario,s.id)}</legend><select aria-label="Opponent preset" value="" onChange={e=>{if(e.target.value)onChange({...overrides,[s.id]:{...botProfiles[e.target.value as BotStyle]}})}}><option value="">Choose archetype</option>{botStyles.map(v=><option key={v}>{v}</option>)}</select>
 <p>Statistical targets (fit all five targets below; achieved frequencies may differ)</p>{(['vpip','pfr','threeBet','flopCbet','foldFlopCbet'] as const).map(key=><label key={key}>{{vpip:'VPIP',pfr:'PFR',threeBet:'3-bet',flopCbet:'Flop c-bet',foldFlopCbet:'Fold to flop c-bet'}[key]} % <input type="number" min={0} max={key==='pfr'?targets.vpip:100} value={targets[key]} onChange={e=>{const n=Math.max(0,Math.min(100,Number(e.target.value)));const next={...targets,[key]:n};next.pfr=Math.min(next.pfr,next.vpip);onChange({...overrides,[s.id]:{...p,targets:next}})}}/></label>)}<CalibrationPanel key={JSON.stringify([scenario,p,style])} scenario={scenario} id={s.id} profile={{...p,targets}} style={style} onApply={v=>onChange({...overrides,[s.id]:v})}/><p>Advanced internal policy weights (changing these clears fitted context weights)</p><label>Aggression weight {Math.round(p.aggression*100)}% <input type="range" min={0} max={100} value={Math.round(p.aggression*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,weights:undefined,aggression:Number(e.target.value)/100}})}/></label>
 <label>Fold weight {Math.round(p.fold*100)}% <input type="range" min={0} max={100} value={Math.round(p.fold*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,weights:undefined,fold:Number(e.target.value)/100}})}/></label>
 <label>Wager sizing preference: {p.sizingBias===undefined||p.sizingBias===0?'Neutral':p.sizingBias<0?'Smaller ('+Math.round(p.sizingBias*100)+')':'Larger (+'+Math.round(p.sizingBias*100)+')'} <input aria-label={seatName(scenario,s.id)+' wager sizing preference'} type="range" min={-100} max={100} step={5} value={Math.round((p.sizingBias??0)*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,sizingBias:Number(e.target.value)/100}})}/></label>
 <p><small>Smaller to larger legal wagers, conditional on betting or raising; neutral = 0. Not an observed percentage or target. Hand strength and legal limits still matter.</small></p>
 <p>Observed in retained completed hands: <SizingSummary row={sizing[s.id]?.All}/></p>
 <button type="button" onClick={()=>{const next={...overrides};delete next[s.id];onChange(next)}}>Use table default</button></fieldset>
 })}<p>These are policy parameters, not observed action frequencies. Changes apply to new hands.</p></details>
}
