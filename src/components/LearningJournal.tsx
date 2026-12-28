import {useState} from 'react'
type Prediction={choice:string;reason:string;street:string;seed:number|null;decision:number}
const key='plometry.learning.v1'
function read():Prediction[]{try{const data=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(data)?data:[]}catch{return []}}
export function recordPrediction(p:Prediction){try{localStorage.setItem(key,JSON.stringify([...read(),p].slice(-200)))}catch{/* Practice remains usable when storage is unavailable. */}}
export function LearningJournal(){
 const [rows,setRows]=useState(read)
 return <details className="analysis-section" onToggle={e=>{if(e.currentTarget.open)setRows(read())}}><summary>Learning journal · saved predictions</summary><p>Review your last 200 committed predictions and reasoning. These are not graded; compare your reasoning with the coach at the original decision.</p><button type="button" onClick={()=>setRows(read())}>Refresh journal</button>{rows.slice().reverse().map((p,i)=><section key={i}><strong>{p.street} · {p.choice}</strong><p>{p.reason}</p><small>Seed {p.seed} · decision {p.decision}</small></section>)}</details>
}
