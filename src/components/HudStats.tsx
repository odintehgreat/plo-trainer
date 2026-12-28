import {useState} from 'react'
import {hudStats} from '../engine/hudStats'
import {position} from '../engine/scenario'
import type {ArchivedHand} from '../engine/sessionArchive'
export function HudStats({hands}:{hands:ArchivedHand[]}){
 const [pos,setPos]=useState('')
 const positions=[...new Set(hands.flatMap(a=>a.hand.scenario.seats.map(s=>position(a.hand.scenario,s.id))))]
 const rows=hudStats(hands,pos||undefined)
 return <details><summary>Observed player HUD statistics</summary><label>Position <select value={pos} onChange={e=>setPos(e.target.value)}><option value="">All positions</option>{positions.map(p=><option key={p}>{p}</option>)}</select></label><p>Completed retained hands only. Counts are observed, not predicted. RFI and 3-bet opportunities currently require recorded bot legality. Small samples are noisy.</p>{Object.entries(rows).map(([id,row])=><section key={id}><h4>Seat {id}</h4><div className="control-row">{Object.entries(row).map(([name,c])=><span key={name}>{name}: <strong>{(100*c.hits/c.opportunities).toFixed(0)}%</strong> ({c.hits}/{c.opportunities})</span>)}</div></section>)}</details>
}
