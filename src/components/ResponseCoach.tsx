import type {sensitivity} from '../engine/sensitivity'
import {comparativeCoaching} from '../engine/comparativeCoaching'
import {bestMadeHand} from '../engine/madeHand'
import {drawFeatures} from '../engine/posteriorRanges'
import {actorLegal} from '../engine/bots'
import {pot} from '../engine/betting'
import {recommendAction,type ActionEstimate} from '../engine/actionRecommendation'
import {useEffect,useState} from 'react'
import {responseEV} from '../engine/responseEV'
import {posteriorRanges} from '../engine/posteriorRanges'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import {seatName} from '../engine/scenario'
import type {ManualHand} from '../engine/manualHand'
import type {BotStyle,BotOverrides,BotMove} from '../engine/bots'
export function ResponseCoach({hand,style,overrides,history,infer,amount,onEstimates}:{hand:ManualHand;style:BotStyle;overrides:BotOverrides;history:BotMove[];infer:boolean;amount?:number;onEstimates?:(rows:ActionEstimate[])=>void}){
 const [result,setResult]=useState<{ranges:ReturnType<typeof posteriorRanges>;responses:ReturnType<typeof responseEV>}|null>(null)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(true)
 const [retry,setRetry]=useState(0)
 const [future,setFuture]=useState(true)
 const [deep,setDeep]=useState(false)
 const [sensitivityId,setSensitivityId]=useState<number|null>(null)
 const [sweep,setSweep]=useState<ReturnType<typeof sensitivity>|null>(null)
 const [sweepError,setSweepError]=useState('')
 useEffect(()=>{
 setSweep(null);setSweepError('')
 if(sensitivityId===null)return
 const view=publicEquityScenario(hand,hand.scenario.heroId),e=publicActionInference(hand,view,history)
 const evidence=infer?e:{live:e.live.map(()=>[]),folded:e.folded.map(()=>[])}
 const worker=new Worker(new URL('../engine/posterior.worker.ts',import.meta.url),{type:'module'})
 worker.onmessage=e=>{if(e.data.error)setSweepError(e.data.error);else setSweep(e.data.sensitivity)}
 worker.onerror=e=>setSweepError(e.message)
 worker.postMessage({range:[view,evidence],response:[view,hand.betting,evidence,style,overrides,256,42,amount,false],sensitivityId})
 return ()=>worker.terminate()
 },[hand,history,infer,style,overrides,amount,sensitivityId])
 useEffect(()=>{
 onEstimates?.([]);setBusy(true);setResult(null)
 let worker:Worker|undefined
 const timer=window.setTimeout(()=>{
 setBusy(true);setError('');setResult(null)
 try{
 const view=publicEquityScenario(hand,hand.scenario.heroId),e=publicActionInference(hand,view,history)
 const evidence=infer?e:{live:e.live.map(()=>[]),folded:e.folded.map(()=>[])}
 worker=new Worker(new URL('../engine/posterior.worker.ts',import.meta.url),{type:'module'})
 worker.onmessage=e=>{setBusy(false);if(e.data.error){setError(e.data.error);setResult(null)}else {setResult(e.data);onEstimates?.(e.data.responses)}}
 worker.onerror=e=>{setBusy(false);setError(e.message);setResult(null)}
 worker.postMessage({range:[view,evidence,1500,42],response:[view,hand.betting,evidence,style,overrides,deep?2400:600,42,amount,future,deep?12000:1800]})
 }catch(e){setBusy(false);setError(String(e))}
 },350)
 return ()=>{window.clearTimeout(timer);worker?.terminate()}
 },[hand,history,infer,style,overrides,amount,retry,onEstimates,future,deep])
 const pick=result&&!busy?recommendAction(result.responses):null
 const view=publicEquityScenario(hand,hand.scenario.heroId),hole=view.seats.find(s=>s.id===view.heroId)!.cards.filter(c=>c!==null),board=view.board.filter(c=>c!==null)
 const made=bestMadeHand(hole,board),draw=drawFeatures(hole,board,made?.rank[0]??0),legal=actorLegal(hand.betting)
 const selected=result?.responses.find(r=>r.action===pick?.action&&r.risk===pick?.risk)
 return <section>{busy&&<p role="status">Updating model…</p>}{error&&<p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
 {result&&!busy&&<><details><summary>Opponent ranges {result.ranges.ess<200?'· low confidence':''}</summary><p>Range effective samples: {Math.round(result.ranges.ess)} / 1500 {result.ranges.ess<200?'— noisy estimate':''}</p>{result.ranges.rows.map(r=><div key={r.id}><strong>{seatName(hand.scenario,r.id)}</strong><div className="range-bar" role="img" aria-label={r.buckets.map((n,i)=>(result.ranges.preflop?['Weak','Medium','Strong']:['High card / pair','Two pair / trips','Straight or better'])[i]+' '+Math.round(n*100)+'%').join(', ')}>{r.buckets.map((n,i)=><span key={i} style={{width:n*100+'%'}} className={'range-bucket-'+i}/>)}</div><small>{r.buckets.map((n,i)=>(result.ranges.preflop?['Weak','Medium','Strong']:['High card / pair','Two pair / trips','Straight+'])[i]+' '+Math.round(n*100)+'%').join(' · ')}{!result.ranges.preflop?' · board nuts '+Math.round(r.nuts*100)+'% · flush draw '+Math.round(r.draw*100)+'% · ace-high flush draw '+Math.round(r.nutFlush*100)+'% · straight draw '+Math.round(r.straightDraw*100)+'% · wrap '+Math.round(r.wrap*100)+'% · missed turn draw / river below straight '+Math.round(r.missed*100)+'%':''}</small></div>)}</details>
 {result.responses[0]&&result.responses[0].effectiveSamples<200&&<small>Low confidence · {Math.round(result.responses[0].effectiveSamples)} effective samples <button onClick={()=>setDeep(true)} disabled={deep}>Refine</button></small>}<h4>Modeled EV · {future?'future streets':'showdown only'}</h4>{recommendAction(result.responses)?<p className="coach-pick">Model favors {pick?.action} {pick?.risk||''} · {made?.category??'Preflop'}{draw.straightOuts>0?' · '+draw.straightOuts+' straight completions':''}{draw.flush?' · flush draw':''}{legal?.call?' · '+Math.round(100*legal.call/(pot(hand.betting)+legal.call))+'% pot odds':''}{selected&&['bet','raise'].includes(selected.action)?' · '+Math.round(selected.allFold*100)+'% all fold':''}{selected?' · EV '+selected.ev.toFixed(1):''} · {comparativeCoaching(result.responses)}</p>:<small>Close or uncertain estimates</small>}<table><thead><tr><th>Action</th><th>Modeled EV</th><th>±</th>{future&&<th>Future Δ</th>}</tr></thead><tbody>{result.responses.some(r=>r.action==='call')&&<tr><td>Fold</td><td>0</td><td>—</td>{future&&<td>0</td>}</tr>}{result.responses.map(row=><tr key={row.action+row.risk}><td>{row.action} {row.risk||''}</td><td>{row.ev.toFixed(2)}</td><td>±{row.margin.toFixed(2)}</td>{future&&<td>{row.futureDelta.toFixed(2)}</td>}</tr>)}</tbody></table><details><summary>Opponent responses</summary>{result.responses.map(row=><details key={row.action+row.risk} open={row.risk===amount}><summary>{row.action} {row.risk} chips · modeled EV {row.ev.toFixed(2)} · all fold {(row.allFold*100).toFixed(1)}% · reraise {(row.reraise*100).toFixed(1)}%</summary><p>Effective samples: {Math.round(row.effectiveSamples)} / {row.proposals} · {(row.elapsedMs/1000).toFixed(2)}s {row.effectiveSamples<200?'— noisy estimate':''}</p>{row.responses.map(r=><p key={r.id}>{seatName(hand.scenario,r.id)}: {r.reached?('fold '+(r.fold*100).toFixed(1)+'% · call '+(r.call*100).toFixed(1)+'% · raise '+(r.raise*100).toFixed(1)+'%'):'not reached'} (reached {(r.reached*100).toFixed(1)}%)</p>)}</details>)}</details></>}
 <details><summary>Opponent sensitivity</summary><label>Opponent <select value={sensitivityId??''} onChange={e=>setSensitivityId(e.target.value?Number(e.target.value):null)}><option value="">Choose opponent</option>{view.seats.filter(s=>s.id!==view.heroId).map(s=><option key={s.id} value={s.id}>{seatName(view,s.id)}</option>)}</select></label>{sweepError&&<p role="alert">{sweepError}</p>}{sensitivityId!==null&&!sweep&&!sweepError&&<small>Comparing tendencies…</small>}{sweep?.map(s=><p key={s.delta}>{s.delta<0?'Calls more':s.delta>0?'Folds more':'Current model'}: {s.best?.action} {s.best?.risk||''} · EV {s.best?.ev.toFixed(1)} · {s.ess<200?'low confidence':s.alternative&&s.best.ev-s.best.margin>s.alternative.ev+s.alternative.margin?'separated estimate':'uncertain'}</p>)}<small>Showdown-only comparison; changes future response weights, not historical evidence.</small></details><details><summary>Estimate assumptions</summary><label><input type="checkbox" checked={deep} onChange={e=>setDeep(e.target.checked)}/> Deeper sampling (up to 12s response budget)</label><label><input type="checkbox" checked={future} onChange={e=>setFuture(e.target.checked)}/> Simulate future streets</label><p>Range buckets describe sampled holdings, not bluff intent. Draws and board nuts overlap made-hand buckets. Ace-high flush draws are not necessarily nut outs; missed draw is a conservative river proxy. Compare ranges with conditioning off to see the effect of the observed line. Response estimates condition on reaching each seat; hero folds to subsequent aggression on the current street. Future streets use a hero policy using small independent equity samples and pot odds and configured opponent policies, with only street-visible cards. Future Δ compares against immediate showdown; not optimal play. Future equity reweights live opponents by observed and simulated action likelihoods; unobserved seats use a strength proxy. Small inner samples are noisy and may fall back to uniform sampling if unsupported.</p></details></section>
}
