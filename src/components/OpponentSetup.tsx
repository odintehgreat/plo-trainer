import {useMemo} from 'react'
import {historyKey,loadHistory} from '../engine/handHistory'
import {chronologicalSplit} from '../engine/empiricalFit'
import {importedProfiles,importedProfileSeed} from '../engine/importedProfiles'
import {archetypeNotes} from '../engine/regPolicy'
import {SizingSummary} from './SizingSummary'
import type {SizingRows} from '../engine/sizingStats'
import {streets} from '../engine/betting'
import {CalibrationPanel} from './CalibrationPanel'
import {botProfiles,botStyles,profileFor,type BotStyle,type BotOverrides} from '../engine/bots'
import {seatName,type Scenario} from '../engine/scenario'
export function OpponentSetup({scenario,style,overrides,onChange,disabled,sizing}:{scenario:Scenario;style:BotStyle;overrides:BotOverrides;onChange:(v:BotOverrides)=>void;disabled:boolean;sizing:SizingRows}){
 let raw:string|null=null
 if(!disabled)try{raw=localStorage.getItem(historyKey)}catch{/* optional storage */}
 const samples=useMemo(()=>{
  const hands=loadHistory(raw).hands,split=chronologicalSplit(hands)
  const eligible=(rows:typeof hands)=>importedProfiles(rows).filter(r=>r.archetype&&r.tableSize===scenario.seats.length)
  return [...eligible(split.train).map(r=>({r,key:'train:'+r.alias,label:'Earlier 70% training'})),...eligible(hands).map(r=>({r,key:'all:'+r.alias,label:'All hands (descriptive)'}))]
 },[raw,scenario.seats.length])
 return <details><summary>Individual opponents</summary>{scenario.seats.filter(s=>s.id!==scenario.heroId).map(s=>{
 const p=profileFor(style,overrides,s.id)
 const targets=p.targets??{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45}
 return <fieldset key={s.id} disabled={disabled}><legend>{seatName(scenario,s.id)}</legend><select aria-label="Opponent preset" value="" onChange={e=>{if(e.target.value)onChange({...overrides,[s.id]:{...botProfiles[e.target.value as BotStyle]}})}}><option value="">Choose archetype</option>{botStyles.map(v=><option key={v}>{v}</option>)}</select>{samples.length>0&&<><label>Imported profile <select aria-label={'Imported profile for '+seatName(scenario,s.id)} value="" onChange={e=>{const match=samples.find(x=>x.key===e.target.value),seed=match&&importedProfileSeed(match.r);if(seed)onChange({...overrides,[s.id]:seed})}}><option value="">Choose observed sample</option>{samples.map(({r,key,label})=><option key={key} value={key}>{label} · {r.alias} · {r.archetype} · {r.counts.VPIP.opportunities} hands</option>)}</select></label><small>Choose the earlier 70% training sample to reserve later hands for evaluation. All hands is descriptive only. Seeds an archetype and supported statistical targets, not a finished fit. Unsupported secondary metrics retain editable defaults.</small></>}{p.archetype&&<p><small><strong>Game plan:</strong> {archetypeNotes[p.archetype].wins} <strong>Potential weakness:</strong> {archetypeNotes[p.archetype].weakness}</small></p>}
 <p>Statistical targets (fit action rates and optional sizing targets; achieved frequencies may differ)</p>{(['vpip','pfr','threeBet','flopCbet','foldFlopCbet'] as const).map(key=><label key={key}>{{vpip:'VPIP',pfr:'PFR',threeBet:'3-bet',flopCbet:'Flop c-bet',foldFlopCbet:'Fold to flop c-bet'}[key]} % <input type="number" min={0} max={key==='pfr'?targets.vpip:100} value={targets[key]} onChange={e=>{const n=Math.max(0,Math.min(100,Number(e.target.value)));const next={...targets,[key]:n};next.pfr=Math.min(next.pfr,next.vpip);onChange({...overrides,[s.id]:{...p,targets:next}})}}/></label>)}<details><summary>Optional street sizing targets</summary><p>Target the mean position in the legal raise/bet range, from 0% minimum to 100% maximum. Leave blank to skip fitting a street.</p>{streets.map(street=><label key={street}>{street} mean size % <input aria-label={street+' sizing target'} type="number" min={0} max={100} placeholder="No target" value={p.sizingTargets?.[street]??''} onChange={e=>{const next={...p.sizingTargets};if(e.target.value==='')delete next[street];else next[street]=Math.max(0,Math.min(100,Number(e.target.value)));onChange({...overrides,[s.id]:{...p,sizingTargets:next}})}}/></label>)}</details><CalibrationPanel key={JSON.stringify([scenario,p,style])} scenario={scenario} id={s.id} profile={{...p,targets}} style={style} onApply={v=>onChange({...overrides,[s.id]:v})}/><p>Advanced internal policy weights (changing these clears fitted context weights)</p><label>Aggression weight {Math.round(p.aggression*100)}% <input type="range" min={0} max={100} value={Math.round(p.aggression*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,weights:undefined,headsUpWeights:undefined,aggression:Number(e.target.value)/100}})}/></label>
 <label>Fold weight {Math.round(p.fold*100)}% <input type="range" min={0} max={100} value={Math.round(p.fold*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,weights:undefined,headsUpWeights:undefined,fold:Number(e.target.value)/100}})}/></label>
 <label>Wager sizing preference: {p.sizingBias===undefined||p.sizingBias===0?'Neutral':p.sizingBias<0?'Smaller ('+Math.round(p.sizingBias*100)+')':'Larger (+'+Math.round(p.sizingBias*100)+')'} <input aria-label={seatName(scenario,s.id)+' wager sizing preference'} type="range" min={-100} max={100} step={5} value={Math.round((p.sizingBias??0)*100)} onChange={e=>onChange({...overrides,[s.id]:{...p,sizingBias:Number(e.target.value)/100,streetSizingBias:undefined}})}/></label>
 <p><small>Smaller to larger legal wagers, conditional on betting or raising; neutral = 0. Not an observed percentage or target. Hand strength and legal limits still matter. Moving this slider replaces fitted street sizing biases.</small></p>
 <p>Observed in retained completed hands: <SizingSummary row={sizing[s.id]?.All}/></p>
 <button type="button" onClick={()=>{const next={...overrides};delete next[s.id];onChange(next)}}>Use table default</button></fieldset>
 })}<p>These are policy parameters, not observed action frequencies. Changes apply to new hands.</p></details>
}
