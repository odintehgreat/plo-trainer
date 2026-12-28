import {useState} from 'react'
import {startBetting,contribute,nextStreet,pot} from '../engine/betting'
import {seatName,type Scenario} from '../engine/scenario'
export function BettingPanel({scenario}:{scenario:Scenario}){
 const [state,setState]=useState(()=>startBetting(scenario))
 const [amount,setAmount]=useState(2)
 const [error,setError]=useState('')
 return <details className="analysis-section"><summary>Betting ledger · {state.street} · Pot {pot(state)}</summary>
 <p>Manual practice ledger. Blinds are posted automatically. Contributions are chip transfers, not yet validated poker actions; street advancement is manual and independent of board cards.</p>
 <div className="control-row"><label>Contribution <input type="number" min={0} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button type="button" onClick={()=>{setState(startBetting(scenario));setError('')}}>Reset hand</button><button type="button" disabled={state.street==='River'} onClick={()=>setState(nextStreet(state))}>Next betting street</button></div>
 <table><thead><tr><th>Seat</th><th>Remaining</th><th>Street</th><th>Total</th><th>Transfer</th></tr></thead><tbody>{state.players.map(p=><tr key={p.id}><td>{seatName(scenario,p.id)}</td><td>{p.remaining}</td><td>{p.street}</td><td>{p.total}</td><td><button type="button" disabled={!Number.isSafeInteger(amount)||amount<=0||amount>p.remaining} onClick={()=>{try{setState(contribute(state,p.id,amount));setError('')}catch(e){setError(String(e))}}}>Add</button></td></tr>)}</tbody></table>
 {error&&<p role="alert">{error}</p>}
 <p>Practice prompt: What might a large contribution on this street suggest about an opponent’s range? What other explanations fit?</p>
 </details>
}
