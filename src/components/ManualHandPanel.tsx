import {useState} from 'react'
import {beginHand,actHand,type ManualHand} from '../engine/manualHand'
import {legalActions,pot,type Action} from '../engine/betting'
import {seatName,type Scenario} from '../engine/scenario'
export function ManualHandPanel({scenario}:{scenario:Scenario}){
 const [hand,setHand]=useState<ManualHand|null>(null)
 const [amount,setAmount]=useState(2)
 const [error,setError]=useState('')
 const start=()=>{try{setHand(beginHand(scenario));setError('')}catch(e){setError(String(e))}}
 const act=(action:Action,n=0)=>{try{if(hand&&hand.betting.actorId!==null)setHand(actHand(hand,hand.betting.actorId,action,n));setError('')}catch(e){setError(String(e))}}
 const state=hand?.betting
 const actor=state?.actorId
 const legal=state&&actor!=null&&!hand?.result?legalActions(state.players.filter(p=>!p.folded&&p.remaining>0).length===1?{...state,currentBet:Math.max(...state.players.filter(p=>!p.folded).map(p=>p.street))}:state,actor):null
 return <details className="analysis-section"><summary>Play a practice hand (manual)</summary><p>Independent simulated hand using current seat, blind and stack settings. All cards visible; control every seat. New hands reset starting stacks and ignore sandbox cards and ranges.</p><button type="button" onClick={start}>Deal new hand</button>
 {hand&&state&&<><h3>{state.street} · Pot {pot(state)}</h3><p>Board: {hand.scenario.board.filter(Boolean).join(' ')||'Preflop'}</p>{state.players.map(p=><p key={p.id}><strong>{seatName(hand.scenario,p.id)}{actor===p.id&&!hand.result?' · To act':''}</strong> · {hand.scenario.seats.find(s=>s.id===p.id)?.cards.join(' ')} · {p.folded?'Folded':p.remaining+' chips'} · contributed {p.total}</p>)}
 {legal&&<div className="control-row"><button type="button" onClick={()=>act('fold')}>Fold</button><button type="button" onClick={()=>act(legal.check?'check':'call')}>{legal.check?'Check':'Call '+legal.call}</button>{legal.min!==null&&legal.max!==null&&<><label>Additional chips ({legal.min}–{legal.max}) <input type="number" min={legal.min} max={legal.max} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button type="button" disabled={!Number.isSafeInteger(amount)||amount<legal.min||amount>legal.max} onClick={()=>act(legal.aggressive,amount)}>{legal.aggressive}</button><button type="button" onClick={()=>act(legal.aggressive,legal.max!)}>Pot / max</button></>}</div>}
 {hand.result&&<section><h3>Hand complete</h3>{hand.result.awards.map((p,i)=><p key={i}>{i===0?'Main pot':'Side pot '+i}: {p.amount} → {p.winners.map(id=>seatName(hand.scenario,id)).join(', ')}</p>)}{hand.result.players.map(p=><p key={p.id}>{seatName(hand.scenario,p.id)}: payout {p.payout}, final stack {p.stack}</p>)}</section>}</>}
 {error&&<p role="alert">{error}</p>}</details>
}
