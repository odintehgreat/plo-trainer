import { RangeLibrary } from './RangeLibrary'
import { RangeTemplatePicker } from './RangeTemplatePicker'
import { RangeComposition } from './RangeComposition'
import type { RangeComposition as Composition } from '../engine/rangeComposition'
import { useEffect,useState } from 'react'
import { handClasses,type RangeRule,type WeightedHand } from '../engine/ranges'
import type { CardCode } from '../engine/cards'
type Preview={composition:Composition;combinations:number;totalWeight:number;possible:number;coverage:number;averageWeight:number;examples:WeightedHand[]}
export function RangePreview({position,blocked,fixed,rules,onChange}:{position:string;blocked:CardCode[];fixed:CardCode[];rules?:RangeRule[];onChange:(rules:RangeRule[]|undefined)=>void}){
 const effective=rules??[{handClass:'Any hand' as const,weight:100}]
 const [state,setState]=useState<{key:string;result?:Preview;error?:string}|null>(null)
 const key=JSON.stringify({rules:effective,blocked,fixed})
 useEffect(()=>{
   let active=true
   let worker:Worker
   try{worker=new Worker(new URL('../engine/rangePreview.worker.ts',import.meta.url),{type:'module'})}
   catch(error){queueMicrotask(()=>{if(active)setState({key,error:String(error)})});return()=>{active=false}}
   worker.onmessage=event=>{if(active)setState({key,...event.data});worker.terminate()}
   worker.onerror=event=>{if(active)setState({key,error:event.message||'Range preview failed'});worker.terminate()}
   worker.postMessage(JSON.parse(key))
   return()=>{active=false;worker.terminate()}
 },[key])
 const current=state?.key===key?state:null
 return <div>
 <p>{rules?'Custom range saved with this seat.':'Uniform range (default).'} Relative weights add when classes overlap. Custom ranges affect showdown equity; other hand-intelligence tools still use card-only bounds.</p>
 <RangeTemplatePicker position={position} onApply={onChange}/>
 <RangeLibrary rules={effective} onApply={onChange}/>
 <div className="control-row"><button className="text-button" type="button" onClick={()=>onChange([{handClass:'AAxx',weight:100}])}>Start with AAxx</button><button className="text-button" type="button" onClick={()=>onChange([])}>Clear weights</button><button className="text-button" type="button" onClick={()=>onChange(undefined)}>Reset to uniform</button></div>
 {handClasses.map(handClass=><label className="range-rule" key={handClass}>{handClass}<input type="number" min={0} max={100} value={effective.find(r=>r.handClass===handClass)?.weight??0} onChange={e=>onChange([...effective.filter(r=>r.handClass!==handClass),{handClass,weight:Math.max(0,Math.min(100,Number(e.target.value)||0))}])}/></label>)}
 {current?.result?<><p><strong>{current.result.coverage.toFixed(2)}% coverage</strong> · {current.result.combinations.toLocaleString()} / {current.result.possible.toLocaleString()} legal combinations</p><progress max={100} value={current.result.coverage} aria-label="Range coverage"/><p>Total relative weight {current.result.totalWeight.toLocaleString()} · Average included weight {current.result.averageWeight.toFixed(2)}</p><RangeComposition composition={current.result.composition}/><p>Examples: {current.result.examples.map(h=>h.cards.join(' ')+' ('+h.weight+')').join(' · ')||'None'}</p>{!current.result.combinations&&<p role="alert">No legal combinations match this range.</p>}</>:<p role="status">{current?.error??'Calculating range…'}</p>}
 <p>Coverage counts positive-weight combinations once, regardless of weight. It is conditional on known cards, not a percentage of all preflop hands or an action frequency. Save the scenario to retain ranges across sessions.</p>
 </div>
}
