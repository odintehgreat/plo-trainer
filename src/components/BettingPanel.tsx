import {useState} from 'react'
import {startBetting,playAction,legalActions,advanceRound,pot,type Action} from '../engine/betting'
import {seatName,type Scenario} from '../engine/scenario'
export function BettingPanel({scenario}:{scenario:Scenario}){
 const [state,setState]=useState(()=>startBetting(scenario))
 const [amount,setAmount]=useState(2)
 const [error,setError]=useState('')
 const [last,setLast]=useState('')
 function act(id:number,action:Action,n=0){try{setState(playAction(state,id,action,n));setLast(seatName(scenario,id)+' chose '+action+(n?' '+n:''));setError('')}catch(e){setError(String(e))}}
 return <details className="analysis-section"><summary>Betting practice · {state.street} · Pot {pot(state)}</summary>
 <p>Act in seat order. Sizes are additional chips, not raise-to totals. Completed rounds unlock the next betting street; board cards remain independent.</p>
 <div className="control-row"><label>Bet/raise chips <input type="number" min={0} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button type="button" onClick={()=>{setState(startBetting(scenario));setError('');setLast('')}}>Reset hand</button><button type="button" disabled={state.actorId!==null||state.street==='River'||state.players.filter(p=>!p.folded).length<2} onClick={()=>setState(advanceRound(state))}>Next betting street</button></div>
 {state.players.map(p=>{const legal=state.actorId===p.id?legalActions(state.players.filter(q=>!q.folded&&q.remaining>0).length===1?{...state,currentBet:Math.max(...state.players.filter(q=>!q.folded).map(q=>q.street))}:state,p.id):null;return <div className="analysis-section" key={p.id}><strong>{seatName(scenario,p.id)} · {p.folded?'Folded':p.remaining===0?'All-in':p.remaining+' chips'}</strong>{state.actorId===p.id&&<strong> · To act</strong>}<p>Street {p.street} · Total {p.total}</p>{legal&&<><div className="control-row"><button type="button" onClick={()=>act(p.id,'fold')}>Fold</button>{legal.check?<button type="button" onClick={()=>act(p.id,'check')}>Check</button>:<button type="button" onClick={()=>act(p.id,'call')}>Call {legal.call}</button>}{legal.min!==null&&legal.max!==null&&<><button type="button" disabled={!Number.isSafeInteger(amount)||amount<legal.min||amount>legal.max} onClick={()=>act(p.id,legal.aggressive,amount)}>{legal.aggressive} {amount}</button><button type="button" onClick={()=>act(p.id,legal.aggressive,legal.max!)}>Max {legal.max}</button></>}</div><p>{legal.min!==null?'Legal additional aggression: '+legal.min+'–'+legal.max:'No aggression available'}</p></>}</div>})}
 {state.actorId===null&&<p>{state.players.filter(p=>!p.folded).length===1?'Hand ended by folds; settlement pending.':state.street==='River'?'Showdown ready; settlement pending.':'Round complete.'}</p>}{error&&<p role="alert">{error}</p>}{last&&<p>{last}. What value hands, draws or bluffs could explain that choice?</p>}
 </details>
}
