import {useEffect,useState} from 'react'
import type {callSettlementEV} from '../engine/callSettlementEV'
import {projectCall} from '../engine/callProjection'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import type {ManualHand} from '../engine/manualHand'
import type {BotMove} from '../engine/bots'
import {seatName} from '../engine/scenario'
import {useChipDisplay} from './ChipDisplayContext'

export function CallPrice({projection}:{projection:NonNullable<ReturnType<typeof projectCall>>}){
 const {format}=useChipDisplay(projection.next.bigBlind)
 return <div className="call-price"> <p data-call-eligible={projection.eligibleTotal}>Call <strong>{format(projection.call)}</strong> · eligible projected pot <strong>{format(projection.eligibleTotal)}</strong>{projection.ineligibleTotal>0?<> · <strong>{format(projection.ineligibleTotal)}</strong> not winnable</>:null}</p>
 <p>Break-even share: <strong>{(projection.breakEven*100).toFixed(1)}%</strong>{projection.cost!==projection.call?' · net cost '+format(projection.cost)+' after refund':''}.</p>
 <small>Assumes other live players match outstanding bets within their stacks, then showdown without further bets. {projection.pots.length>1?'Share is weighted across eligible pots, not whole-field win probability.':''}</small>
</div>
}
export function SidePotCoach({hand,history,infer}:{hand:ManualHand;history:BotMove[];infer:boolean}){
 const {unit,format,amount}=useChipDisplay(hand.betting.bigBlind)
 const [result,setResult]=useState<ReturnType<typeof callSettlementEV>|null>(null)
 const [error,setError]=useState('')
 const [retry,setRetry]=useState(0)
 const projection=projectCall(hand.betting)
 useEffect(()=>{
  let worker:Worker|undefined
  const timer=window.setTimeout(()=>{
   try{
    const view=publicEquityScenario(hand,hand.scenario.heroId)
    const evidence=publicActionInference(hand,view,infer?history:[])
    worker=new Worker(new URL('../engine/callSettlement.worker.ts',import.meta.url),{type:'module'})
    worker.onmessage=e=>{if(e.data.error)setError(e.data.error);else setResult(e.data.result)}
    worker.onerror=e=>setError(e.message)
    worker.postMessage([view,hand.betting,evidence,retry?3000:1200,42,retry?5000:1200])
   }catch(e){setError(String(e))}
  },120)
  return ()=>{window.clearTimeout(timer);worker?.terminate()}
 },[hand,history,infer,retry])
 if(!projection)return null
 return <section className="side-pot-coach" aria-label="Pot-aware call coaching"><h4>Call or fold</h4>
 <CallPrice projection={projection}/> {error?<p role="alert">{error} <button type="button" onClick={()=>{setError('');setResult(null);setRetry(n=>n+1)}}>Retry</button></p>:!result?<p role="status">Estimating pot-aware call EV…</p>:<>
 <p>Call EV <strong>{unit==='chips'?result.ev.toFixed(2):format(result.ev)}</strong>{unit==='chips'?' chips':''} · Fold EV 0 · ±{unit==='chips'?result.margin.toFixed(2):format(result.margin)}</p>
 <p>{result.ess<200?'Low confidence / insufficient effective samples.':result.ev>result.margin?'Call favored in this showdown-only model.':result.ev< -result.margin?'Fold favored in this showdown-only model.':'Call and fold are close within the sampling margin.'}</p>
 <details><summary>Pot breakdown · {Math.round(result.ess)} effective samples</summary><p>Expected return: {amount(result.expectedPayout)}; net call cost {format(result.cost)}.</p>{result.pots.map(p=><p key={p.index}><strong>{p.index?'Side pot '+p.index:'Main pot'} · {format(p.amount)}</strong> — {p.canWin?((p.share*100).toFixed(1)+'% expected share · '+amount(p.expectedPayout)):'Not eligible'} · {p.eligible.map(id=>seatName(hand.scenario,id)).join(', ')}</p>)}<small>Share includes ties and odd chips. Approximate sampling margin, not a solver or guarantee.</small></details>
 {result.ess<200&&retry===0&&<button type="button" onClick={()=>{setResult(null);setRetry(1)}}>Refine call estimate</button>}</>}
 </section>
}
