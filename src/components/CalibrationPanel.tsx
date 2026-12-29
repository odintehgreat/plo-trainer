import {useEffect,useRef,useState} from 'react'
import {fitProfile,targetMetrics,wilson} from '../engine/calibration'
import {streets} from '../engine/betting'
import type {Scenario} from '../engine/scenario'
import type {BotProfile,BotStyle} from '../engine/bots'
const pct=(n:number|null)=>n===null?'—':(100*n).toFixed(1)+'%'
const rate=(hits:number,n:number)=>n?pct(hits/n)+' ('+hits+'/'+n+')':'—'
type Fit=ReturnType<typeof fitProfile>
function ContextTable({rows,preflop}:{rows:Fit['holdoutReport']['preflop'];preflop?:boolean}){
 return <div style={{overflowX:'auto'}}><table><thead><tr><th>Context</th><th>Decisions</th><th>Fold</th><th>Call</th><th>Check</th><th>Raise</th>{preflop&&<><th>Open</th><th>Limp</th><th>3-bet</th><th>Further raise</th><th>Continue</th></>}</tr></thead><tbody>{Object.entries(rows).sort(([a],[b])=>a.localeCompare(b)).map(([key,r])=><tr key={key}><th scope="row">{key}</th><td>{r.opportunities}</td>{(['fold','call','check','raise'] as const).map(a=><td key={a}>{rate(r[a],r.opportunities)}</td>)}{preflop&&<><td>{rate(r.open,r.openOpportunity)}</td><td>{rate(r.limp,r.limpOpportunity)}</td><td>{rate(r.threeBet,r.threeBetOpportunity)}</td><td>{rate(r.furtherRaise,r.furtherRaiseOpportunity)}</td><td>{rate(r.continued,r.continueOpportunity)}</td></>}</tr>)}</tbody></table>{!Object.keys(rows).length&&<p>No opportunities in this batch.</p>}</div>
}
export function CalibrationPanel({scenario,id,profile,style,onApply}:{scenario:Scenario;id:number;profile:BotProfile;style:BotStyle;onApply:(p:BotProfile)=>void}){
 const [result,setResult]=useState<Fit|null>(null)
 const [error,setError]=useState(''),[progress,setProgress]=useState<number|null>(null),[count,setCount]=useState(250),[seed,setSeed]=useState(42)
 const worker=useRef<Worker|null>(null)
 useEffect(()=>()=>worker.current?.terminate(),[])
 function stop(){worker.current?.terminate();worker.current=null;setProgress(null)}
 function start(){stop();setResult(null);setError('');try{
 const w=new Worker(new URL('../engine/calibration.worker.ts',import.meta.url),{type:'module'});worker.current=w;setProgress(0)
 w.onmessage=e=>{if(worker.current!==w)return;if(e.data.result){setResult(e.data.result);stop()}else if(e.data.error){setError(e.data.error);stop()}else setProgress(e.data.fraction)}
 w.onerror=e=>{if(worker.current!==w)return;setError(e.message);stop()};w.postMessage([scenario,id,profile,style,count,seed])
 }catch(e){setError(String(e));stop()}}
 function download(){if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='plometry-calibration-seat-'+id+'-seed-'+result.training.seed+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const candidates=21+4*streets.filter(s=>profile.sizingTargets?.[s]!==undefined).length
 return <div><label>Hands per candidate <select value={count} disabled={progress!==null} onChange={e=>setCount(Number(e.target.value))}>{[100,250,1000,5000].map(n=><option key={n}>{n}</option>)}</select></label><label>Calibration seed <input aria-label="Calibration seed" type="number" min={0} max={4294967295} value={seed} disabled={progress!==null} onChange={e=>setSeed(Math.max(0,Math.min(4294967295,Math.floor(Number(e.target.value)))))}/></label><button type="button" disabled={progress!==null} onClick={start}>Fit statistical targets ({candidates*count} training hands)</button>{progress!==null&&<><progress value={progress} max={1}/><button type="button" onClick={stop}>Cancel</button></>}{error&&<p role="alert">{error}</p>}{result&&<section aria-label="Calibration report"><p>Penalized training RMS: {result.trainingError.toFixed(1)}. {result.tableSize} seats · {result.training.hands} training hands (seed {result.training.seed}) · independent {result.holdoutReport.hands}-hand holdout (seed {result.holdoutReport.seed}).</p>
 <p>Simulated frequencies, not real-player population targets. Holdout net: {result.holdoutReport.bbPer100.toFixed(1)} BB/100 (approx. SE {result.holdoutReport.standardErrorBB100.toFixed(1)}; no rake). Fitting action frequencies does not establish profitability. Approximate 95% Wilson intervals for action rates and sampling margins for sizing; repeated decisions within a hand may be dependent.</p>
 <div style={{overflowX:'auto'}}><table><thead><tr><th>Action target</th><th>Goal</th><th>Training</th><th>Holdout</th><th>95% interval</th></tr></thead><tbody>{targetMetrics.map(([k,t])=>{const c=result.holdout[k],train=result.training.hud[k],goal=result.profile.targets[t],bounds=c?wilson(c.hits,c.opportunities):null;return <tr key={k}><th scope="row">{k}</th><td>{goal}%</td><td>{rate(train?.hits??0,train?.opportunities??0)}</td><td>{rate(c?.hits??0,c?.opportunities??0)}</td><td>{bounds?pct(bounds[0])+'–'+pct(bounds[1]):'—'}</td></tr>})}</tbody></table></div>
 <details open><summary>Street sizing · training and holdout</summary><div style={{overflowX:'auto'}}><table><thead><tr><th>Street</th><th>Goal</th><th>Train mean</th><th>Holdout mean (95%)</th><th>Small / mid / large</th><th>Flexible / fixed / unknown</th></tr></thead><tbody>{streets.map(street=>{const t=result.training.sizing[street],r=result.holdoutReport.sizing[street],goal=result.profile.sizingTargets?.[street];return <tr key={street}><th scope="row">{street}</th><td>{goal===undefined?'—':goal+'%'}</td><td>{pct(t.mean)}</td><td>{pct(r.mean)} {r.interval?' ('+pct(r.interval[0])+'–'+pct(r.interval[1])+')':''}</td><td>{r.small} / {r.middle} / {r.large}</td><td>{r.flexible} / {r.fixed} / {r.unknown}</td></tr>})}</tbody></table></div><small>Sizes are percentages of the flexible legal interval, not of pot. Three equal-width buckets; fixed sizes excluded from mean.</small></details>
 <details><summary>Preflop class, position, raise tier and stack depth · holdout</summary><ContextTable rows={result.holdoutReport.preflop} preflop/></details>
 <details><summary>River made hand, price and field size · holdout</summary><ContextTable rows={result.holdoutReport.river}/></details>
 <button type="button" onClick={download}>Export calibration report (JSON)</button> <button type="button" onClick={()=>onApply(result.profile)}>Apply fitted policy weights</button></section>}</div>
}
