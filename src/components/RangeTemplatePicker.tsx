import { useState } from 'react'
import { rangePositions,rangeActions,rangeTemplate,templatePosition,type RangePosition,type RangeAction } from '../engine/rangeTemplates'
import type { RangeRule } from '../engine/ranges'
export function RangeTemplatePicker({position,onApply}:{position:string;onApply:(rules:RangeRule[])=>void}){
 const [override,setOverride]=useState<RangePosition|null>(null)
 const [action,setAction]=useState<RangeAction>('Open')
 const selected=override??templatePosition(position)
 const rules=rangeTemplate(selected,action)
 return <div className="range-template">
 <strong>Illustrative preflop templates</strong>
 <div className="control-row"><label>Position <select value={override??'auto'} onChange={e=>setOverride(e.target.value==='auto'?null:e.target.value as RangePosition)}><option value="auto">Current seat ({selected===templatePosition(position)?selected:templatePosition(position)})</option>{rangePositions.map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Action <select value={action} onChange={e=>setAction(e.target.value as RangeAction)}>{rangeActions.map(a=><option key={a}>{a}</option>)}</select></label>
 <button type="button" className="text-button" onClick={()=>onApply(rules)}>Apply template</button></div>
 <p>{rules.map(r=>r.handClass+': '+r.weight).join(' · ')}</p>
 <p>Editable teaching assumptions, not solver-derived ranges or action probabilities. Raise means a raise facing prior action. Applying replaces this seat’s current weights; changing position later does not silently alter them.</p>
 </div>
}
