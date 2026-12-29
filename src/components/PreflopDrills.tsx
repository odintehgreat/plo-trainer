import {useState} from 'react'
import {buildPreflopDrill,preflopDrills} from '../engine/preflopDrills'
import {cardColor,SUIT_SYMBOL,type CardSuit} from '../engine/cards'
export function PreflopDrills({fourColor}:{fourColor:boolean}){
 const [index,setIndex]=useState(0)
 const [choice,setChoice]=useState<number|null>(null)
 const d=preflopDrills[index],spot=buildPreflopDrill(d)
 const selected=choice===null?null:spot.choices[choice]
 const aligned=selected?.action===spot.preferred.action
 const change=(n:number)=>{setIndex(n);setChoice(null)}
 return <section className="analysis-section preflop-drill"><div className="drill-heading"><div><h1>Preflop drills</h1><p>Choose an action, then see a short strategic explanation.</p></div><label>Scenario <select aria-label="Preflop scenario" value={index} onChange={e=>change(Number(e.target.value))}>{preflopDrills.map((d,i)=><option key={d.title} value={i}>{i+1}. {d.title}</option>)}</select></label></div>
 <div className="drill-spot"><h2>{d.title}</h2><div className="drill-facts"><span>{spot.scenario.seats.length} players</span><span>{spot.position}</span><span>{d.stackBB} BB effective</span><span>{spot.tier}</span><span>Pot {spot.pot} chips</span></div>
 <div className="hole-cards drill-cards" aria-label="Your four cards">{d.cards.map(c=><span key={c} className="practice-card playing-card"><span className={'card-face '+cardColor(c[1] as CardSuit,fourColor)}><strong>{c[0]}</strong><span>{SUIT_SYMBOL[c[1] as CardSuit]}</span></span></span>)}</div>
 <p>{spot.history.length?spot.history.map(m=>m.position+' '+m.action+(m.amount?' '+m.amount:'')).join(' · '):'Blinds posted; no voluntary action yet.'}</p>{d.opponent&&<p>{d.opponent}</p>}
 <div className="control-row" role="group" aria-label="Drill legal actions">{spot.choices.map((c,i)=><button type="button" key={c.label} aria-pressed={choice===i} disabled={choice!==null} onClick={()=>setChoice(i)}>{c.label}</button>)}</div>
 {selected&&<div className="drill-feedback" role="status"><strong>{aligned?'Good strategic direction':'Consider '+spot.preferred.label.toLowerCase()}</strong><p>You chose {selected.label.toLowerCase()}. Suggested: {spot.preferred.label.toLowerCase()} · {spot.holding}.</p><p>{spot.reason}</p><small>{d.steal?'This is an exploitative steal, not a value raise. ':''}Illustrative strategic preference, not a solved range or exact best sizing.</small></div>}
 </div><div className="control-row"><button type="button" disabled={index===0} onClick={()=>change(index-1)}>Previous scenario</button><button type="button" disabled={choice===null} onClick={()=>setChoice(null)}>Try again</button><button type="button" onClick={()=>change((index+1)%preflopDrills.length)}>Next scenario</button><small>{index+1} / {preflopDrills.length}</small></div></section>
}
