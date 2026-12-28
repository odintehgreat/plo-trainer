import {useState} from 'react'
import {DecisionCoach} from './DecisionCoach'
import {advanceBranch,continueBranch,startBranch,type Checkpoint} from '../engine/counterfactual'
import {actorLegal} from '../engine/bots'
import {pot,type Action} from '../engine/betting'
import {seatName} from '../engine/scenario'
export function CounterfactualBranch({checkpoint,originalStack}:{checkpoint:Checkpoint;originalStack:number}){
 const [branch,setBranch]=useState(()=>startBranch(checkpoint))
 const [amount,setAmount]=useState(()=>actorLegal(checkpoint.hand.betting)?.min??0)
 const [error,setError]=useState('')
 const {hand,history}=branch
 const hero=hand.scenario.heroId
 const first=history.length===checkpoint.history.length
 const legal=!hand.result&&hand.betting.actorId===hero?actorLegal(hand.betting):null
 const same=(action:Action,n=0)=>first&&checkpoint.chosen.action===action&&checkpoint.chosen.amount===n
 function act(action:Action,n=0){
  try{const next=advanceBranch(branch,checkpoint,action,n);setBranch(next);setAmount(actorLegal(next.hand.betting)?.min??0);setError('')}catch(e){setError(String(e))}
 }
 return <section className="analysis-section" aria-label="Alternative practice hand">
 <h3>Alternative hand</h3><p>Retrospective replay: same starting private cards and earlier actions, fresh future cards and bot decisions. One outcome is not an EV comparison.</p>
 <button type="button" onClick={()=>{setBranch(startBranch(checkpoint));setAmount(actorLegal(checkpoint.hand.betting)?.min??0);setError('')}}>Reset alternative</button>
 <h4>{hand.betting.street} · Pot {pot(hand.betting)}</h4><p>Board: {hand.scenario.board.filter(Boolean).join(' ')||'Preflop'}</p>
 {hand.betting.players.map(p=><p key={p.id}>{seatName(hand.scenario,p.id)} · {p.id===hero||hand.result&&hand.betting.players.filter(q=>!q.folded).length>1&&!p.folded?hand.scenario.seats.find(s=>s.id===p.id)?.cards.join(' '):'🂠 🂠 🂠 🂠'} · {p.folded?'Folded':p.remaining+' chips'} · contributed {p.total}</p>)}
 {legal&&<><DecisionCoach hand={hand} history={history} style={checkpoint.style} overrides={checkpoint.overrides}/>
 <div className="control-row"><button type="button" disabled={same('fold')} onClick={()=>act('fold')}>Fold</button>
 <button type="button" disabled={same(legal.check?'check':'call',legal.check?0:legal.call)} onClick={()=>act(legal.check?'check':'call')}>{legal.check?'Check':'Call '+legal.call}</button>
 {legal.min!==null&&legal.max!==null&&<><label>Additional chips ({legal.min}–{legal.max}) <input type="number" min={legal.min} max={legal.max} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button type="button" disabled={!Number.isSafeInteger(amount)||amount<legal.min||amount>legal.max||same(legal.aggressive,amount)} onClick={()=>act(legal.aggressive,amount)}>{legal.aggressive}</button><button type="button" disabled={same(legal.aggressive,legal.max)} onClick={()=>act(legal.aggressive,legal.max!)}>Pot / max</button></>}
 </div></>}
 {!hand.result&&!legal&&<button type="button" onClick={()=>{try{const next=continueBranch(branch,checkpoint);setBranch(next);setAmount(actorLegal(next.hand.betting)?.min??0);setError('')}catch(e){setError(String(e))}}}>Continue opponents</button>}
 <details><summary>Alternative actions ({history.length-checkpoint.history.length})</summary>{history.slice(checkpoint.history.length).map((m,i)=><p key={i}>{m.street} · {seatName(hand.scenario,m.id)} · {m.action} {m.amount||''}</p>)}</details>
 {hand.result&&<><h4>Alternative complete</h4><p>Original hero final stack: {originalStack} chips · Alternative: {hand.result.players.find(p=>p.id===hero)?.stack} chips</p>{hand.result.awards.map((p,i)=><p key={i}>{i===0?'Main pot':'Side pot '+i}: {p.amount} → {p.winners.map(id=>seatName(hand.scenario,id)).join(', ')}</p>)}</>}
 {error&&<p role="alert">{error}</p>}
 </section>
}
