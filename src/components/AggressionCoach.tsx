import {useState} from 'react'
import {actorLegal} from '../engine/bots'
import {pot} from '../engine/betting'
import {aggressionEV,bluffThreshold} from '../engine/aggressionEV'
import type {ManualHand} from '../engine/manualHand'
export function AggressionCoach({hand,equity}:{hand:ManualHand;equity:number}){
 const [fold,setFold]=useState(30)
 const [override,setOverride]=useState<number|null>(null)
 const state=hand.betting,legal=actorLegal(state)
 const live=state.players.filter(p=>!p.folded)
 const hero=live.find(p=>p.id===hand.scenario.heroId)
 const opponent=live.find(p=>p.id!==hero?.id)
 if(!legal||legal.min===null||legal.max===null||!hero)return null
 if(live.length!==2||!opponent)return <p>Aggression EV comparison currently requires one live opponent. Multiway response modeling is pending.</p>
 const sizes=[...new Set([legal.min,Math.round((legal.min+legal.max)/2),legal.max])]
 const p=pot(state)
 return <section><h4>Bet / raise sensitivity</h4><label>Assumed opponent fold probability: {fold}% <input type="range" min={0} max={100} value={fold} onChange={e=>setFold(Number(e.target.value))}/></label>
 <label>Equity when called (%) <input type="number" min={0} max={100} value={override??Math.round(equity*100)} onChange={e=>setOverride(Math.max(0,Math.min(100,Number(e.target.value))))}/></label><button type="button" onClick={()=>setOverride(null)}>Use estimated equity</button>
 <table><thead><tr><th>Additional chips</th><th>Model EV</th><th>Pure bluff break-even folds</th></tr></thead><tbody>{sizes.map(risk=>{
 const matched=hero.street+risk-opponent.street
 const valid=matched>=0&&matched<=opponent.remaining&&opponent.total<=hero.total+risk
 return <tr key={risk}><td>{risk}</td><td>{valid?aggressionEV(p,risk,matched,(override??equity*100)/100,fold/100).toFixed(2):'Stack mismatch'}</td><td>{valid?(100*bluffThreshold(p,risk)).toFixed(1)+'%':'—'}</td></tr>
 })}</tbody></table><p>Hypothetical fold-or-call model, no reraises or future betting. Fold probability is your assumption, not a prediction; equity when called may be lower than current range equity. Sizes exceeding effective stacks are omitted.</p></section>
}
