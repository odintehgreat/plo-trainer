import {useEffect,useState} from 'react'
import {responseEV} from '../engine/responseEV'
import {posteriorRanges} from '../engine/posteriorRanges'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import {seatName} from '../engine/scenario'
import type {ManualHand} from '../engine/manualHand'
import type {BotStyle,BotOverrides,BotMove} from '../engine/bots'
export function ResponseCoach({hand,style,overrides,history,infer,amount}:{hand:ManualHand;style:BotStyle;overrides:BotOverrides;history:BotMove[];infer:boolean;amount?:number}){
 const [result,setResult]=useState<{ranges:ReturnType<typeof posteriorRanges>;responses:ReturnType<typeof responseEV>}|null>(null)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(true)
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
 let worker:Worker|undefined
 const timer=window.setTimeout(()=>{
 setBusy(true);setError('')
 try{
 const view=publicEquityScenario(hand,hand.scenario.heroId),e=publicActionInference(hand,view,history)
 const evidence=infer?e:{live:e.live.map(()=>[]),folded:e.folded.map(()=>[])}
 worker=new Worker(new URL('../engine/posterior.worker.ts',import.meta.url),{type:'module'})
 worker.onmessage=e=>{setBusy(false);if(e.data.error){setError(e.data.error);setResult(null)}else setResult(e.data)}
 worker.onerror=e=>{setBusy(false);setError(e.message);setResult(null)}
 worker.postMessage({range:[view,evidence,1500,42],response:[view,hand.betting,evidence,style,overrides,600,42,amount]})
 }catch(e){setBusy(false);setError(String(e))}
 },350)
 return ()=>{window.clearTimeout(timer);worker?.terminate()}
 },[hand,history,infer,style,overrides,amount,retry])
 return <section><h4>Opponent ranges and response estimates</h4>{busy&&<p role="status">Updating model…</p>}{error&&<p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
 {result&&<><p>Range effective samples: {Math.round(result.ranges.ess)} / 1500 {result.ranges.ess<200?'— noisy estimate':''}</p>{result.ranges.rows.map(r=><div key={r.id}><strong>{seatName(hand.scenario,r.id)}</strong><div className="range-bar" role="img" aria-label={r.buckets.map((n,i)=>(result.ranges.preflop?['Weak','Medium','Strong']:['High card / pair','Two pair / trips','Straight or better'])[i]+' '+Math.round(n*100)+'%').join(', ')}>{r.buckets.map((n,i)=><span key={i} style={{width:n*100+'%'}} className={'range-bucket-'+i}/>)}</div><small>{r.buckets.map((n,i)=>(result.ranges.preflop?['Weak','Medium','Strong']:['High card / pair','Two pair / trips','Straight+'])[i]+' '+Math.round(n*100)+'%').join(' · ')}{!result.ranges.preflop?' · direct flush draw '+Math.round(r.draw*100)+'%':''}</small></div>)}
 {result.responses.map(row=><details key={row.risk} open={row.risk===amount}><summary>{row.risk} chips · modeled EV {row.ev.toFixed(2)} · all fold {(row.allFold*100).toFixed(1)}% · reraise {(row.reraise*100).toFixed(1)}%</summary><p>Effective samples: {Math.round(row.effectiveSamples)} / 600 {row.effectiveSamples<200?'— noisy estimate':''}</p>{row.responses.map(r=><p key={r.id}>{seatName(hand.scenario,r.id)}: {r.reached?('fold '+(r.fold*100).toFixed(1)+'% · call '+(r.call*100).toFixed(1)+'% · raise '+(r.raise*100).toFixed(1)+'%'):'not reached'} (reached {(r.reached*100).toFixed(1)}%)</p>)}</details>)}</>}
 <p>Range buckets describe sampled holdings, not bluff intent. Flush draws overlap made-hand buckets. Response estimates condition on reaching each seat; hero folds to reraises, otherwise immediate showdown. No future betting.</p></section>
}
