import { useState } from 'react'
import type { RangeComposition as Composition } from '../engine/rangeComposition'
const groups=[['ranks','Rank presence'],['suits','Suitedness'],['pairs','Pair structure'],['classes','Hand classes']] as const
export function RangeComposition({composition}:{composition:Composition}){
 const [group,setGroup]=useState<keyof Composition>('ranks')
 return <section aria-label="Weighted range composition">
 <h3>Weighted range composition</h3>
 <div className="control-row">{groups.map(([key,label])=><button type="button" className="text-button" key={key} aria-pressed={group===key} onClick={()=>setGroup(key)}>{label}</button>)}</div>
 {composition[group].map(row=><div className="range-composition-row" key={row.label}><span>{row.label}</span><progress max={100} value={row.percent} aria-label={row.label}/><strong>{row.percent.toFixed(1)}%</strong></div>)}
 <p>Percent of this seat’s weighted legal combinations before conditioning on other unknown ranges. Rank presence and hand classes overlap; suitedness and pair structure are exclusive.</p>
 </section>
}
