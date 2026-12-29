import type {ManualHand} from '../engine/manualHand'
import {seatName} from '../engine/scenario'
import type {responseEV} from '../engine/responseEV'
import {useChipDisplay} from './ChipDisplayContext'

import type {OpponentContext} from '../engine/opponentContext'
import {OpponentProfileSnapshot} from './OpponentProfileSnapshot'

type Row=ReturnType<typeof responseEV>[number]
const percent=(n:number)=>Math.round(n*100)+'%'
export function OpponentResponseBars({row,hand,focusId,onFocus,opponents}:{opponents?:OpponentContext;row:Row;hand:ManualHand;focusId?:number|null;onFocus?:(id:number|null)=>void}){
 const {format}=useChipDisplay(hand.betting.bigBlind)
 const focusable=(id:number)=>hand.betting.players.some(p=>p.id===id&&!p.folded&&p.remaining>0)
 const activeFocus=row.responses.some(r=>r.id===focusId&&focusable(r.id))?focusId:null
 const profileId=activeFocus??(Object.keys(opponents??{}).length===1?Number(Object.keys(opponents!)[0]):null)
 const aggressive=row.action==='bet'||row.action==='raise'
 return <section className="response-predictions" aria-label="Selected action opponent predictions" data-response-risk={row.risk}>
  <h4>Opponent response · {row.action}{row.risk?' +'+format(row.risk):''}</h4>
  <small>Predicted action if reached · current street only</small>
  {onFocus&&activeFocus!=null&&<div className="response-focus-controls"><small>Focused on {seatName(hand.scenario,activeFocus)} · EV still includes everyone</small><button type="button" onClick={()=>onFocus(null)}>All opponents</button></div>}
  {row.effectiveSamples<200&&<p className="response-warning">Low overall confidence · {Math.round(row.effectiveSamples)} effective samples</p>}
  {row.responses.filter(r=>activeFocus==null||r.id===activeFocus).map(r=>{
   const parts=[{key:'fold',label:'Fold',p:r.fold},{key:'call',label:'Call',p:r.call},...(!aggressive||r.check>0?[{key:'check',label:'Check',p:r.check}]:[]),{key:'raise',label:aggressive?'Raise':'Bet/raise',p:r.raise}]
   return <div className="response-prediction-seat" key={r.id} data-response-seat={r.id}>
    <div className="response-prediction-heading">{onFocus&&focusable(r.id)?<button type="button" className="response-seat-focus" aria-label={'Focus response coach on '+seatName(hand.scenario,r.id)} aria-pressed={activeFocus===r.id} onClick={()=>onFocus(activeFocus===r.id?null:r.id)}>{seatName(hand.scenario,r.id)}</button>:<strong>{seatName(hand.scenario,r.id)}</strong>}<small>Reached {percent(r.reached)}</small></div>
    {r.reached>0?<><div className="response-prediction-bar" role="img" aria-label={parts.map(p=>p.label+' '+percent(p.p)).join(', ')}>{parts.map(p=><span key={p.key} data-response-action={p.key} data-probability={p.p} style={{width:p.p*100+'%'}} className={'response-segment-'+p.key}/>)}</div>
      <div className="response-prediction-labels">{parts.map(p=><span key={p.key}><i className={'response-segment-'+p.key}/>{p.label} {percent(p.p)}</span>)}</div>
      {r.effectiveSamples<200&&<small className="response-warning">Noisy seat estimate · {Math.round(r.effectiveSamples)} effective reached samples</small>}
    </>:<small>Not reached in sampled paths</small>}
    {r.id===profileId&&opponents?.[r.id]&&<OpponentProfileSnapshot opponent={opponents[r.id]} evidence={r.handEvidence}/>}
   </div>
  })}
  <small>Reach is the share of simulations where this seat acts before the first opponent bet or raise. Premium preflop aces simulate subsequent raises separately. Conditional bars are not independent fold probabilities.</small>
 </section>
}
