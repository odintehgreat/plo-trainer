import { useState } from 'react'
import { exportRanges,importRanges,RANGE_LIBRARY_KEY,type SavedRange } from '../engine/rangeLibrary'
import type { RangeRule } from '../engine/ranges'
export function RangeLibrary({rules,onApply}:{rules:RangeRule[];onApply:(rules:RangeRule[])=>void}){
 const [items,setItems]=useState<SavedRange[]>(()=>{try{return importRanges(localStorage.getItem(RANGE_LIBRARY_KEY)??exportRanges([]))}catch{return []}})
 const [name,setName]=useState('')
 const [error,setError]=useState('')
 function persist(next:SavedRange[]){try{localStorage.setItem(RANGE_LIBRARY_KEY,exportRanges(next));setItems(next);setError('')}catch(e){setError(String(e))}}
 function download(){const url=URL.createObjectURL(new Blob([exportRanges(items.length?items:[{name:name.trim()||'Current range',rules}])],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='plometry-ranges.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function upload(file:File){try{if(file.size>5_000_000)throw Error('File too large');const imported=importRanges(await file.text());const stored=importRanges(localStorage.getItem(RANGE_LIBRARY_KEY)??exportRanges([]));if(stored.length+imported.length>1000)throw Error('Library limit: 1000 ranges');persist([...stored,...imported])}catch(e){setError(String(e))}}
 return <section aria-label="Reusable range library"><strong>Reusable ranges</strong><div className="control-row"><input aria-label="Range name" placeholder="Range name" maxLength={120} value={name} onChange={e=>setName(e.target.value)}/><button type="button" disabled={!name.trim()||items.length>=1000} onClick={()=>{persist([...items,{name:name.trim(),rules:structuredClone(rules)}]);setName('')}}>Save range</button><button type="button" onClick={download}>Export library</button><label>Import JSON <input type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value=''}}/></label></div>
 {items.map((item,i)=><div className="control-row" key={i}><span>{item.name}</span><button type="button" onClick={()=>onApply(structuredClone(item.rules))}>Apply</button><button type="button" onClick={()=>persist(items.filter((_,j)=>j!==i))}>Delete</button></div>)}{error&&<p role="alert">{error}</p>}</section>
}
