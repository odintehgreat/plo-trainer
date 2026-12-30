import {SizingSummary} from './SizingSummary'
import {observedSizing} from '../engine/sizingStats'
import {streets} from '../engine/betting'
import {useState} from 'react'
import {hudStatsReport,aggressionFactor} from '../engine/hudStats'
import {position} from '../engine/scenario'
import type {ArchivedHand} from '../engine/sessionArchive'
export function HudStats({hands}:{hands:ArchivedHand[]}){
 const [pos,setPos]=useState('')
 const positions=[...new Set(hands.flatMap(a=>a.hand.scenario.seats.map(s=>position(a.hand.scenario,s.id))))]
 const {rows,completed,skipped}=hudStatsReport(hands,pos||undefined),sizing=observedSizing(hands,pos||undefined)
 return <details><summary>Observed player HUD statistics</summary><label>Position <select value={pos} onChange={e=>setPos(e.target.value)}><option value="">All positions</option>{positions.map(p=><option key={p}>{p}</option>)}</select></label><p>Completed retained hands: {completed}. {skipped?skipped+' incomplete or inconsistent histories excluded. ':''}Counts are observed, not predicted. Legal opportunities are replayed for human and bot actions. Small samples are noisy. Wager size is relative to the legal additional-chip interval at action time (0% minimum, 100% maximum); fixed sizes and legacy missing bounds are counted separately.</p>{Object.entries(rows).map(([id,row])=><section key={id}><h4>Seat {id}</h4><div className="control-row">{Object.entries(row).map(([name,c])=><span key={name}>{name}: <strong>{(100*c.hits/c.opportunities).toFixed(0)}%</strong> ({c.hits}/{c.opportunities})</span>)}</div><p>Postflop aggression factor: {streets.slice(1).map(s=>s+' '+(aggressionFactor(row,s)?.toFixed(1)??'—')).join(' · ')}</p><h5>Observed wager sizing</h5><p>All streets: <SizingSummary row={sizing[Number(id)]?.All}/></p><details><summary>By street</summary>{streets.map(street=><p key={street}>{street}: <SizingSummary row={sizing[Number(id)]?.[street]}/></p>)}</details></section>)}</details>
}
