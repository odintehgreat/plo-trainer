import {useState} from 'react'
import {startBetting,applyAction,legalActions,nextStreet,pot,type Action} from '../engine/betting'
import {seatName,type Scenario} from '../engine/scenario'
export function BettingPanel({scenario}:{scenario:Scenario}){
 const [state,setState]=useState(()=>startBetting(scenario))
 const [amount,setAmount]=useState(2)
 const [error,setError]=useState('')
 const [last,setLast]=useState('')
 function act(id:number,action:Action,n=0){try{setState(applyAction(state,id,action,n));setLast(seatName(scenario,id)+' chose '+action+(n?' '+n:''));setError('')}catch(e){setError(String(e))}}
 return <details className="analysis-section"><summary>Betting practice · {state.street} · Pot {pot(state)}</summary>
 <p>Choose a seat and action. Sizes are additional chips, not raise-to totals. Turn order and automatic street completion are not yet enforced.</p>
 <div className="control-row"><label>Bet/raise chips <input type="number" min={0} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button type="button" onClick={()=>{setState(startBetting(scenario));setError('');setLast('')}}>Reset hand</button><button type="button" disabled={state.street==='River'||state.players.filter(p=>!p.folded).length<2} onClick={()=>setState(nextStreet(state))}>Next betting street</button></div>
 {state.players.map(p=>{const legal=legalActions(state,p.id);return <div className="analysis-section" key={p.id}><strong>{seatName(scenario,p.id)} · {p.folded?'Folded':p.remaining===0?'All-in':p.remaining+' chips'}</strong><p>Street {p.street} · Total {p.total}</p>{legal&&<><div className="control-row"><button type="button" onClick={()=>act(p.id,'fold')}>Fold</button>{legal.check?<button type="button" onClick={()=>act(p.id,'check')}>Check</button>:<button type="button" onClick={()=>act(p.id,'call')}>Call {legal.call}</button>}{legal.min!==null&&legal.max!==null&&<><button type="button" disabled={!Number.isSafeInteger(amount)||amount<legal.min||amount>legal.max} onClick={()=>act(p.id,legal.aggressive,amount)}>{legal.aggressive} {amount}</button><button type="button" onClick={()=>act(p.id,legal.aggressive,legal.max!)}>Max {legal.max}</button></>}</div><p>{legal.min!==null?'Legal additional aggression: '+legal.min+'–'+legal.max:'No aggression available'}</p></>}</div>})}
 {error&&<p role="alert">{error}</p>}{last&&<p>{last}. What value hands, draws or bluffs could explain that choice?</p>}
 </details>
}
