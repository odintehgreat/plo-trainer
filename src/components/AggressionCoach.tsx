import {useState} from 'react'
import {actorLegal,profileFor,type BotStyle,type BotOverrides} from '../engine/bots'
import {pot} from '../engine/betting'
import {multiwayEV,bluffThreshold} from '../engine/aggressionEV'
import {seatName} from '../engine/scenario'
import type {ManualHand} from '../engine/manualHand'
export function AggressionCoach({hand,equity,style,overrides}:{hand:ManualHand;equity:number;style:BotStyle;overrides:BotOverrides}){
 const [folds,setFolds]=useState<Record<number,number>>({})
 const [equities,setEquities]=useState<Record<number,number>>({})
 const state=hand.betting,legal=actorLegal(state)
 const live=state.players.filter(p=>!p.folded)
 const hero=live.find(p=>p.id===hand.scenario.heroId)
 const opponents=live.filter(p=>p.id!==hero?.id)
 if(!legal||legal.min===null||legal.max===null||!hero||!opponents.length)return null
 const sizes=[...new Set([legal.min,Math.round((legal.min+legal.max)/2),legal.max])]
 const p=pot(state)
 const foldFor=(id:number)=>folds[id]??Math.round(profileFor(style,overrides,id).fold*100)
 const eqFor=(n:number)=>equities[n]??Math.round(Math.pow(equity,n/opponents.length)*100)
 return <section><h4>Multiway bet / raise sensitivity</h4>
 {opponents.map(o=><label key={o.id}>{seatName(hand.scenario,o.id)} assumed fold: {o.remaining===0?0:foldFor(o.id)}% <input type="range" min={0} max={100} disabled={o.remaining===0} value={o.remaining===0?0:foldFor(o.id)} onChange={e=>setFolds({...folds,[o.id]:Number(e.target.value)})}/></label>)}
 <details><summary>Assumed equity by number of callers</summary>{opponents.map((_,i)=><label key={i}>{i+1} caller(s) <input type="number" min={0} max={100} value={eqFor(i+1)} onChange={e=>setEquities({...equities,[i+1]:Math.max(0,Math.min(100,Number(e.target.value)))})}/>%</label>)}<button type="button" onClick={()=>setEquities({})}>Reset assumptions</button></details>
 <table><thead><tr><th>Additional chips</th><th>Model EV</th><th>All fold</th><th>Pure bluff threshold</th></tr></thead><tbody>{sizes.map(risk=>{
 const responses=opponents.map(o=>({fold:o.remaining===0?0:foldFor(o.id)/100,matched:hero.street+risk-o.street}))
 const valid=opponents.every((o,i)=>responses[i].matched>=0&&responses[i].matched<=o.remaining&&o.total<=hero.total+risk)&&state.players.every(o=>o.total<=hero.total+risk)
 const result=valid?multiwayEV(p,risk,responses,[0,...opponents.map((_,i)=>eqFor(i+1)/100)]):null
 return <tr key={risk}><td>{risk}</td><td>{result?result.ev.toFixed(2):'Stack mismatch'}</td><td>{result?(result.allFold*100).toFixed(1)+'%':'—'}</td><td>{result?(100*bluffThreshold(p,risk)).toFixed(1)+'%':'—'}</td></tr>
 })}</tbody></table><p>Independent fold-or-call assumptions; no reraises, side pots or future betting. Default fold inputs borrow profile parameters, not predicted frequencies. Default equity for fewer callers is a rough power-law extrapolation, not a simulation; edit it to explore sensitivity. Caller identity is not reflected in equity.</p></section>
}
