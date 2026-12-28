import { useEffect,useState } from 'react'
import { handClasses,type RangeRule,type WeightedHand } from '../engine/ranges'
import type { CardCode } from '../engine/cards'
export function RangePreview({blocked,fixed}:{blocked:CardCode[];fixed:CardCode[]}){
 const [rules,setRules]=useState<RangeRule[]>([{handClass:'AAxx',weight:100}])
 const [state,setState]=useState<{key:string;result?:{combinations:number;totalWeight:number;examples:WeightedHand[]};error?:string}|null>(null)
 const key=JSON.stringify({rules,blocked,fixed})
 useEffect(()=>{
   const worker=new Worker(new URL('../engine/rangePreview.worker.ts',import.meta.url),{type:'module'})
   worker.onmessage=event=>{setState({key,...event.data});worker.terminate()}
   worker.onerror=event=>{setState({key,error:event.message||'Range preview failed'});worker.terminate()}
   worker.postMessage(JSON.parse(key))
   return()=>worker.terminate()
 },[key])
 const current=state?.key===key?state:null
 return <div>
 <p>Explore a hypothetical range for this seat. Relative weights add when classes overlap. This preview does not yet change equity calculations.</p>
 {handClasses.map(handClass=><label className="range-rule" key={handClass}>{handClass}<input type="number" min={0} max={100} value={rules.find(r=>r.handClass===handClass)?.weight??0} onChange={e=>setRules(old=>[...old.filter(r=>r.handClass!==handClass),{handClass,weight:Math.max(0,Math.min(100,Number(e.target.value)||0))}])}/></label>)}
 {current?.result?<><p>{current.result.combinations.toLocaleString()} legal combinations · total relative weight {current.result.totalWeight.toLocaleString()}</p><p>Examples: {current.result.examples.map(h=>h.cards.join(' ')+' ('+h.weight+')').join(' · ')||'None'}</p></>:<p role="status">{current?.error??'Calculating range…'}</p>}
 <p>Broadway-heavy means at least three T–A cards; rundowns include A234. Known cards outside this seat are excluded; known cards in this seat are required.</p>
 </div>
}
