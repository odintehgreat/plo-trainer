import { useState } from 'react'
import { CARD_RANKS, CARD_SUITS, SUIT_SYMBOL, type CardCode } from '../engine/cards'
import type { Runout } from '../engine/runouts'
export function RunoutMatrix({runouts, onApply}:{runouts:Runout[];onApply:(card:CardCode)=>void}){
 const [selected,setSelected]=useState<CardCode|null>(null)
 const active=runouts.find(r=>r.card===selected)
 const labels={ahead:'Ahead',tied:'Tied',behind:'Behind',uncertain:'Uncertain'}
 return <section className="table-controls" aria-label="Next-card runout matrix">
 <strong>Next-card outcomes</strong>
 <div className="runout-legend">{Object.entries(labels).map(([key,label])=><span key={key} className={'runout-'+key}>{label}</span>)}</div>
 <div className="runout-grid">{CARD_RANKS.map(rank=>CARD_SUITS.map(suit=>{
 const card:CardCode=`${rank}${suit}`, result=runouts.find(r=>r.card===card)
 return <button type="button" key={card} disabled={!result} className={result?'runout-'+result.outcome:'runout-blocked'} aria-pressed={selected===card} aria-label={card+(result?', '+labels[result.outcome]+(result.improves?', improves hand':''):', unavailable')} onClick={()=>setSelected(card)}>{rank}{SUIT_SYMBOL[suit]}{result?.improves?' •':''}</button>
 }))}</div>
 {active&&<div><p>{active.card}: {active.category} · {labels[active.outcome]}{active.improves?' · improves hand':''}</p><button className="text-button" type="button" onClick={()=>onApply(active.card)}>Deal this card</button></div>}
 <p>Dots indicate hand improvements. Ahead means no opponent can match or beat the hand on this street; unknown hands may make outcomes uncertain. Not a showdown forecast.</p>
 </section>
}
