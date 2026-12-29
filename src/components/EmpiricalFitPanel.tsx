import {useEffect,useRef,useState} from 'react'
import {chronologicalSplit,modelNames,type EmpiricalReport} from '../engine/empiricalFit'
import type {ImportedHand} from '../engine/handHistory'
const number=(value:number|null,digits=3)=>value===null?'—':value.toFixed(digits)
const percent=(value:number|null)=>value===null?'—':Math.round(value*100)+'%'
function ScoreTable({scores}:{scores:EmpiricalReport['overall']}){
 return <div className="calibration-scroll"><table><thead><tr><th>Model</th><th>Decisions</th><th>Log loss ↓</th><th>Brier ↓</th><th>Top choice ↑</th><th>Size error ↓</th><th>Flexible sizes</th></tr></thead><tbody>{modelNames.map(m=>{const s=scores[m];return <tr key={m}><th scope="row">{m}</th><td>{s.n}</td><td>{number(s.logLoss)}</td><td>{number(s.brier)}</td><td>{percent(s.accuracy)}</td><td>{percent(s.sizeMAE)}</td><td>{s.sizeN}</td></tr>})}</tbody></table></div>
}
export function EmpiricalFitPanel({hands}:{hands:ImportedHand[]}){
 const [fraction,setFraction]=useState(.7),[samples,setSamples]=useState(24),[report,setReport]=useState<EmpiricalReport|null>(null),[progress,setProgress]=useState<number|null>(null),[error,setError]=useState(''),[group,setGroup]=useState(''),[spot,setSpot]=useState(0)
 const worker=useRef<Worker|null>(null)
 useEffect(()=>()=>worker.current?.terminate(),[])
 const split=chronologicalSplit(hands,fraction)
 function stop(){worker.current?.terminate();worker.current=null;setProgress(null)}
 function start(){
  stop();setError('');setReport(null);setGroup('');setSpot(0)
  try{
   const w=new Worker(new URL('../engine/empiricalFit.worker.ts',import.meta.url),{type:'module'});worker.current=w;setProgress(0)
   w.onmessage=e=>{if(worker.current!==w)return;if(e.data.error){setError(e.data.error);stop()}else if(e.data.report){setReport(e.data.report);stop()}else setProgress(e.data.progress)}
   w.onerror=e=>{if(worker.current===w){setError(e.message);stop()}}
   w.postMessage({hands,fraction,samples})
  }catch(e){setError(String(e));stop()}
 }
 function download(){
  if(!report)return
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='plometry-empirical-holdout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 const prediction=report?.predictions[spot]
 return <details><summary>Empirical player fit and chronological holdout</summary>
 <p>Learn public action and sizing tendencies on earlier authorized hands; test on later hands without their private cards or outcomes. This is a predictive study, not a solver or automatic change to live opponents.</p>
 <fieldset disabled={progress!==null}><legend>Time-separated evaluation</legend>
 <div className="control-row"><label>Training share <select aria-label="Empirical training share" value={fraction} onChange={e=>{setFraction(Number(e.target.value));setReport(null)}}>{[.6,.7,.8].map(v=><option key={v} value={v}>{v*100}%</option>)}</select></label>
 <label>Baseline hole samples <select aria-label="Empirical baseline samples" value={samples} onChange={e=>{setSamples(Number(e.target.value));setReport(null)}}>{[12,24,48,96].map(n=><option key={n}>{n}</option>)}</select></label></div>
 <p>{split.dated} dated hands · {split.undated} undated (excluded) · {split.train.length} training · {split.holdout.length} holdout{split.cutoff?' · cutoff '+split.cutoff:''}</p>
 {!split.cutoff&&<small>Import at least two different unambiguous hand timestamps. Reimport the original PokerStars text to recover dates for older local records.</small>}
 <button type="button" disabled={!split.cutoff} onClick={start}>Evaluate chronological holdout</button></fieldset>
 {progress!==null&&<div className="control-row"><progress aria-label="Empirical holdout progress" value={progress} max={1}/><button type="button" onClick={stop}>Cancel evaluation</button></div>}
 {error&&<p role="alert">{error}</p>}
 {report&&<section aria-label="Empirical holdout results"><h3>Later-hand prediction scores</h3><p>{report.trainingDecisions} training decisions · {report.holdoutDecisions} holdout decisions · {report.excludedHoldout} forced/free-fold decisions omitted.</p>
 {(report.trainingHands<30||report.holdoutHands<20)&&<p role="status">Small sample: exploratory only. Do not use these scores to claim a reliable player tendency.</p>}
 <ScoreTable scores={report.overall}/>
 <small>Lower log loss and multiclass Brier are better; top choice accuracy is descriptive. Size error is absolute error in the flexible legal range, conditional on an actual bet/raise. Current/frozen presets average the same random public-board-compatible hole samples and a homogeneous assumed field; no range inference. The pool fit uses earlier hands only; individual fit shrinks sparse player contexts toward the pool.</small>
 <div className="control-row"><label>Score breakdown <select aria-label="Empirical score breakdown" value={group} onChange={e=>setGroup(e.target.value)}><option value="">Select group</option>{Object.keys(report.groups).map(k=><option key={k}>{k}</option>)}</select></label></div>
 {group&&<ScoreTable scores={report.groups[group]}/>}
 {prediction&&<details><summary>Inspect held-out decision evidence</summary><label>Decision <select aria-label="Empirical held-out decision" value={spot} onChange={e=>setSpot(Number(e.target.value))}>{report.predictions.map((p,i)=><option key={i} value={i}>{i+1}. {p.features.street} · {p.features.position} · {p.features.alias}</option>)}</select></label>
 <p>{prediction.features.tableSize} seats · {prediction.features.crowd} · {prediction.features.price} price · {prediction.features.initiative} initiative · training-derived reference: {prediction.referenceStyle}</p>
 <p>Exact-context training opportunities: {prediction.pooled.contextN} pooled, {prediction.individual.playerN} player ({prediction.individual.playerSizeN} flexible wagers).</p>
 <div className="calibration-scroll"><table><thead><tr><th>Action</th><th>Pooled prediction</th><th>Individual prediction</th></tr></thead><tbody>{Object.entries(prediction.individual.actions).filter(([a])=>prediction.features.legal.split(',').includes(a)).map(([a,n])=><tr key={a}><th scope="row">{a}</th><td>{percent(prediction.pooled.actions[a as keyof typeof prediction.pooled.actions])}</td><td>{percent(n)}</td></tr>)}</tbody></table></div>
 <p>Observed later-hand action: {prediction.observed}{prediction.observedSize!==null?' · '+percent(prediction.observedSize)+' of legal range':''}.</p></details>}
 <button type="button" onClick={download}>Export empirical evaluation (JSON)</button>
 <p><small>Do not apply a fitted public action distribution directly to a private-hand bot. Predictive performance does not establish winning strategy, and selected histories may not represent the player population.</small></p>
 </section>}
 </details>
}
