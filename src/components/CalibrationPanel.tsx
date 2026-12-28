import {useEffect,useRef,useState} from 'react'
import {fitProfile,targetMetrics,wilson} from '../engine/calibration'
import type {Scenario} from '../engine/scenario'
import type {BotProfile,BotStyle} from '../engine/bots'
export function CalibrationPanel({scenario,id,profile,style,onApply}:{scenario:Scenario;id:number;profile:BotProfile;style:BotStyle;onApply:(p:BotProfile)=>void}){
 const [result,setResult]=useState<ReturnType<typeof fitProfile>|null>(null)
 const [error,setError]=useState(''),[progress,setProgress]=useState<number|null>(null),[count,setCount]=useState(250)
 const worker=useRef<Worker|null>(null)
 useEffect(()=>()=>worker.current?.terminate(),[])
 function stop(){worker.current?.terminate();worker.current=null;setProgress(null)}
 function start(){stop();setResult(null);setError('');try{
 const w=new Worker(new URL('../engine/calibration.worker.ts',import.meta.url),{type:'module'});worker.current=w;setProgress(0)
 w.onmessage=e=>{if(e.data.result){setResult(e.data.result);stop()}else if(e.data.error){setError(e.data.error);stop()}else setProgress(e.data.fraction)}
 w.onerror=e=>{setError(e.message);stop()};w.postMessage([scenario,id,profile,style,count,42])
 }catch(e){setError(String(e));stop()}}
 return <div><label>Hands per candidate <select value={count} disabled={progress!==null} onChange={e=>setCount(Number(e.target.value))}>{[100,250,1000,5000].map(n=><option key={n}>{n}</option>)}</select></label><button type="button" disabled={progress!==null} onClick={start}>Fit five statistical targets ({21*count} training hands)</button>{progress!==null&&<><progress value={progress} max={1}/><button type="button" onClick={stop}>Cancel</button></>}{error&&<p role="alert">{error}</p>}{result&&<><p>Penalized training RMS: {result.trainingError.toFixed(1)}. Independent {count*2}-hand holdout (approximate 95% Wilson intervals):</p>{targetMetrics.map(([k,t])=>{const c=result.holdout[k],goal=result.profile.targets[t];if(!c)return <p key={k}>{k}: no opportunities · goal {goal}%</p>;const [lo,hi]=wilson(c.hits,c.opportunities);return <p key={k}>{k}: {(100*c.hits/c.opportunities).toFixed(1)}% ({c.hits}/{c.opportunities}) · {Math.round(lo*100)}–{Math.round(hi*100)}% · goal {goal}%</p>})}<button type="button" onClick={()=>onApply(result.profile)}>Apply fitted policy weights</button></>}</div>
}
