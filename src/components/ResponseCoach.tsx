import type {sensitivity,SensitivityAxis} from '../engine/sensitivity'
import {OpponentResponseBars} from './OpponentResponseBars'
import {DecisionExplanation} from './DecisionExplanation'
import {useChipDisplay} from './ChipDisplayContext'
import {PokerRecommendation} from './PokerRecommendation'
import type {ResponseRow,PredictionSettings} from '../engine/predictionCalibration'
import {useEffect,useState,type ReactNode} from 'react'
import {responseEV,selectedResponse} from '../engine/responseEV'
import {posteriorRanges} from '../engine/posteriorRanges'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import {seatName} from '../engine/scenario'
import type {ManualHand} from '../engine/manualHand'
import type {BotStyle,BotOverrides,BotMove} from '../engine/bots'
import type {OpponentContext} from '../engine/opponentContext'
export function ResponseCoach({hand,style,overrides,history,infer,amount,onEstimates,equity,responseFocusId,onResponseFocus,onChooseSize,children,opponents}:{opponents?:OpponentContext;hand:ManualHand;style:BotStyle;overrides:BotOverrides;history:BotMove[];infer:boolean;amount?:number;equity?:number;onEstimates?:(rows:ResponseRow[],settings?:PredictionSettings)=>void;responseFocusId?:number|null;onResponseFocus?:(id:number|null)=>void;onChooseSize?:(n:number)=>void;children?:ReactNode}){
 const {format,amount:chipAmount}=useChipDisplay(hand.betting.bigBlind)
 const [predictionsOpen,setPredictionsOpen]=useState(false)
 const [advancedOpen,setAdvancedOpen]=useState(false)
 const [result,setResult]=useState<{ranges:ReturnType<typeof posteriorRanges>;responses:ReturnType<typeof responseEV>}|null>(null)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(true)
 const [retry,setRetry]=useState(0)
 const [future,setFuture]=useState(true)
 const [deep,setDeep]=useState(false)
 const [sensitivityId,setSensitivityId]=useState<number|null>(null)
 const [sweep,setSweep]=useState<ReturnType<typeof sensitivity>|null>(null)
 const [sweepError,setSweepError]=useState('')
 const [sweepTrials,setSweepTrials]=useState(256)
 const [axis,setAxis]=useState<SensitivityAxis>('fold')
 const premiumPreflop=hand.betting.street==='Preflop'
 const sizingAvailable=premiumPreflop||future&&hand.betting.street!=='River'
 const labels=axis==='fold'?['Calls more','Current','Folds more']:axis==='aggression'?['Less aggressive','Current','More aggressive']:['Smaller sizes','Current','Larger sizes']
 const labelFor=(delta:number)=>labels[delta<0?0:delta>0?2:1]
 useEffect(()=>{
 setSweep(null);setSweepError('')
 if(sensitivityId===null||axis==='sizing'&&!sizingAvailable)return
 const view=publicEquityScenario(hand,hand.scenario.heroId),e=publicActionInference(hand,view,history)
 const evidence=infer?e:{live:e.live.map(()=>[]),folded:e.folded.map(()=>[])}
 const worker=new Worker(new URL('../engine/posterior.worker.ts',import.meta.url),{type:'module'})
 worker.onmessage=e=>{if(e.data.error)setSweepError(e.data.error);else setSweep(e.data.sensitivity)}
 worker.onerror=e=>setSweepError(e.message)
 worker.postMessage({range:[view,evidence],response:[view,hand.betting,evidence,style,overrides,sweepTrials,42,amount,future],sensitivityId,sensitivityAxis:axis})
 return ()=>worker.terminate()
 },[hand,history,infer,style,overrides,amount,sensitivityId,future,sweepTrials,axis,sizingAvailable])
 useEffect(()=>{
 onEstimates?.([]);setBusy(true);setResult(null)
 let worker:Worker|undefined
 const timer=window.setTimeout(()=>{
 setBusy(true);setError('');setResult(null)
 try{
 const view=publicEquityScenario(hand,hand.scenario.heroId),e=publicActionInference(hand,view,history)
 const evidence=infer?e:{live:e.live.map(()=>[]),folded:e.folded.map(()=>[])}
 worker=new Worker(new URL('../engine/posterior.worker.ts',import.meta.url),{type:'module'})
 worker.onmessage=e=>{setBusy(false);if(e.data.error){setError(e.data.error);setResult(null)}else {setResult(e.data);onEstimates?.(e.data.responses,{infer,future})}}
 worker.onerror=e=>{setBusy(false);setError(e.message);setResult(null)}
 worker.postMessage({range:[view,evidence,1500,42],response:[view,hand.betting,evidence,style,overrides,deep?2400:600,42,amount,future,deep?12000:1800]})
 }catch(e){setBusy(false);setError(String(e))}
 },350)
 return ()=>{window.clearTimeout(timer);worker?.terminate()}
 },[hand,history,infer,style,overrides,amount,retry,onEstimates,future,deep])
 const view=publicEquityScenario(hand,hand.scenario.heroId)
 const focused=<T extends {id:number}>(rows:T[])=>responseFocusId==null?rows:rows.filter(r=>r.id===responseFocusId)
 const selected=result?(amount===undefined?[...result.responses].sort((a,b)=>b.ev-a.ev)[0]:selectedResponse(result.responses,amount)):undefined
 const sweepSelected=sweep?.scenarios[1].options.findIndex(r=>(r.action==='bet'||r.action==='raise')&&r.risk===amount)??-1
 const sweepIndex=sweepSelected>=0?sweepSelected:0
 return <section className="response-coach">{busy&&<p role="status" className="coach-waiting">Finding a good play…</p>}{error&&<p role="alert">Could not compare the actions. {error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
 {result&&!busy&&<><PokerRecommendation opponents={opponents} hand={hand} rows={result.responses} equity={equity} amount={amount} onChooseSize={onChooseSize} deep={deep} onRefine={()=>{onEstimates?.([]);setDeep(true)}}/>
 <details className="coach-opponent-disclosure" open={predictionsOpen||responseFocusId!=null} onToggle={e=>{setPredictionsOpen(e.currentTarget.open);if(!e.currentTarget.open&&responseFocusId!=null)onResponseFocus?.(null)}}><summary>Opponent predictions</summary>{selected?<OpponentResponseBars opponents={opponents} row={selected} hand={hand} focusId={responseFocusId} onFocus={onResponseFocus}/>:<p>Choose a legal size to see predicted responses.</p>}</details></>}
 <details className="coach-advanced" open={advancedOpen} onToggle={e=>{setAdvancedOpen(e.currentTarget.open);if(!e.currentTarget.open){setSensitivityId(null);setSweep(null)}}}><summary>Detailed analysis</summary>{advancedOpen&&children}
 {result&&!busy&&<><details><summary>Opponent ranges {result.ranges.ess<200?'· low confidence':''}</summary><p>Range effective samples: {Math.round(result.ranges.ess)} / 1500 {result.ranges.ess<200?'— noisy estimate':''}</p>{focused(result.ranges.rows).map(r=><div key={r.id}><strong>{seatName(hand.scenario,r.id)}</strong><div className="range-bar" role="img" aria-label={r.buckets.map((n,i)=>(result.ranges.preflop?['Weak','Medium','Strong']:['High card / pair','Two pair / trips','Straight or better'])[i]+' '+Math.round(n*100)+'%').join(', ')}>{r.buckets.map((n,i)=><span key={i} style={{width:n*100+'%'}} className={'range-bucket-'+i}/>)}</div><small>{r.buckets.map((n,i)=>(result.ranges.preflop?['Weak','Medium','Strong']:['High card / pair','Two pair / trips','Straight+'])[i]+' '+Math.round(n*100)+'%').join(' · ')}{!result.ranges.preflop?' · board nuts '+Math.round(r.nuts*100)+'% · flush draw '+Math.round(r.draw*100)+'% · ace-high flush draw '+Math.round(r.nutFlush*100)+'% · straight draw '+Math.round(r.straightDraw*100)+'% · wrap '+Math.round(r.wrap*100)+'% · missed turn draw / river below straight '+Math.round(r.missed*100)+'%':''}</small></div>)}</details>
 {result.responses[0]&&result.responses[0].effectiveSamples<200&&<small>Low confidence · {Math.round(result.responses[0].effectiveSamples)} effective samples <button onClick={()=>{onEstimates?.([]);setDeep(true)}} disabled={deep}>Refine</button></small>}<h4>Modeled EV · {future?'future streets':'showdown only'}</h4><DecisionExplanation rows={result.responses} hand={hand} equity={equity}/><table><thead><tr><th>Action (add)</th><th>Modeled EV</th><th>±</th>{future&&<th>Future Δ</th>}</tr></thead><tbody>{result.responses.some(r=>r.action==='call')&&<tr><td>Fold</td><td>0</td><td>—</td>{future&&<td>0</td>}</tr>}{result.responses.map(row=><tr key={row.action+row.risk}><td>{row.action} {row.risk?format(row.risk):''}</td><td>{format(row.ev)}</td><td>±{format(row.margin)}</td>{future&&<td>{format(row.futureDelta)}</td>}</tr>)}</tbody></table><details><summary>Response estimates for all sizes</summary>{result.responses.map(row=><details key={row.action+row.risk} open={row.risk===amount}><summary>{row.action} {chipAmount(row.risk)} · modeled EV {format(row.ev)} · all fold {(row.allFold*100).toFixed(1)}% · reraise {(row.reraise*100).toFixed(1)}%</summary><p>Effective samples: {Math.round(row.effectiveSamples)} / {row.proposals} · {(row.elapsedMs/1000).toFixed(2)}s {row.effectiveSamples<200?'— noisy estimate':''}</p>{focused(row.responses).map(r=><p key={r.id}>{seatName(hand.scenario,r.id)}: {r.reached?('fold '+(r.fold*100).toFixed(1)+'% · call '+(r.call*100).toFixed(1)+'% · raise '+(r.raise*100).toFixed(1)+'%'):'not reached'} (reached {(r.reached*100).toFixed(1)}%)</p>)}</details>)}</details></>}
 <details onToggle={e=>{if(!e.currentTarget.open)setSensitivityId(null)}}><summary>Opponent sensitivity</summary><p>Compare the same actions under three hypothetical forward-policy settings for one opponent.</p><label>Opponent <select aria-label="Opponent" value={sensitivityId??''} onChange={e=>{setSweep(null);setSweepError('');setSensitivityId(e.target.value?Number(e.target.value):null)}}><option value="">Choose opponent</option>{view.seats.filter(s=>s.id!==view.heroId&&hand.betting.players.some(p=>p.id===s.id&&!p.folded&&p.remaining>0)).map(s=><option key={s.id} value={s.id}>{seatName(view,s.id)}</option>)}</select></label> <label>Tendency <select aria-label="Sensitivity tendency" value={axis} onChange={e=>{setSweep(null);setAxis(e.target.value as SensitivityAxis)}}><option value="fold">Fold tendency</option><option value="aggression">Aggression</option><option value="sizing" disabled={!sizingAvailable}>Wager sizing {premiumPreflop?'(preflop reraises and future streets)':'(future streets)'}</option></select></label> <label>Samples per model <select value={sweepTrials} onChange={e=>setSweepTrials(Number(e.target.value))}><option value={256}>256</option><option value={768}>768 (refine)</option></select></label>
 {sensitivityId!==null&&<button type="button" onClick={()=>{setSensitivityId(null);setSweep(null);setSweepError('')}}>{sweep||sweepError?'Clear':'Cancel'}</button>}
 {sweepError&&<p role="alert">{sweepError}</p>}{sensitivityId!==null&&!sweep&&!sweepError&&<p role="status">Comparing tendencies across {future?'future streets':'showdown only'}… Larger tables may take a while.</p>}
 {sweep&&sensitivityId!==null&&sweep.axis===axis&&<div className="sensitivity-result"><p><strong>{sweep.future?'Future-street':'Showdown-only'} comparison</strong> · {Math.round(sweep.scenarios[1].ess)} effective samples / {sweep.trials} proposals {sweep.scenarios[1].ess<200?'— low confidence; refine before interpreting':''}</p>
 <table><thead><tr><th>Action</th>{sweep.scenarios.map(s=><th scope="col" key={s.delta}>{labelFor(s.delta)}</th>)}</tr></thead><tbody>{sweep.scenarios[1].options.map((r,i)=><tr key={r.action+r.risk}><th scope="row">{r.action} {r.risk?format(r.risk):''}</th>{sweep.scenarios.map(s=><td key={s.delta}>{format(s.options[i].ev)}<small>±{format(s.options[i].margin)}</small>{s.delta!==0&&<small>Δ {s.options[i].change.mean>0?'+':''}{format(s.options[i].change.mean)} ±{format(s.options[i].change.margin)}</small>}</td>)}</tr>)}</tbody></table>
 {sweep.second&&<><p>Fixed comparison: <strong>{sweep.first.action} {sweep.first.risk?format(sweep.first.risk):''}</strong> vs {sweep.second.action} {sweep.second.risk?format(sweep.second.risk):''} (top two current-model estimates).</p>{sweep.scenarios.map(s=><p key={s.delta}>{labelFor(s.delta)}: gap {format(s.gap!.mean)} ±{format(s.gap!.margin)} {s.delta!==0&&s.gapChange&&<>· gap change {s.gapChange.mean>0?'+':''}{format(s.gapChange.mean)} ±{format(s.gapChange.margin)} {s.ess>=200&&Math.abs(s.gapChange.mean)>s.gapChange.margin?'· modeled shift':'· uncertain'}</>}</p>)}</>}
 {sweep.scenarios[1].options[sweepIndex]&&<div className="sensitivity-predictions"><strong>Opponent predictions · {sweep.scenarios[1].options[sweepIndex].action} {format(sweep.scenarios[1].options[sweepIndex].risk)}</strong>{sweep.scenarios.map(s=>{
 const option=s.options[sweepIndex],r=option?.response,f=option?.futureAggression
 return <p key={s.delta}><strong>{labelFor(s.delta)}</strong>: {r?.reached?<>Reached {(r.reached*100).toFixed(0)}% · if reached: fold {(r.fold*100).toFixed(0)}%, call {(r.call*100).toFixed(0)}%, check {(r.check*100).toFixed(0)}%, bet/raise {(r.raise*100).toFixed(0)}%{r.effectiveSamples<200?' (noisy)':''}</>:<>Not reached in current-street samples</>}{sweep.future&&f&&<small>Future bets/raises per path: {f.perPath.toFixed(2)} · mean additional size {f.meanAmount===null?'—':format(f.meanAmount)} · mean legal-range position {f.meanPosition===null?'—':(f.meanPosition*100).toFixed(0)+'%'}</small>}</p>
 })}</div>}
 <small>Δ compares the same action against its current-model EV. Margins are approximate two-standard-error sampling measures. The fixed gap comparison is selected from the current estimates, not an independently validated recommendation.</small></div>}
 <small>{axis==='fold'?'Fold weights shift by ±0.20 (bounded 0–1).':axis==='aggression'?'Aggression weights shift by ±0.20 (bounded 0–1); existing sizing policy also depends on aggression.':'Sizing bias shifts by ±0.50 (bounded −1 to +1), favoring smaller/larger legal wagers without changing immediate aggression odds. Sizing affects further same-street aggression and simulated future streets.'} Weights are not actual observed frequencies. Historical evidence stays fixed. All models use matched posterior proposals and seeds; paths may diverge. Future legal-range position is 0% = minimum, 100% = maximum, conditional on flexible aggressive sizes. The modeled hero continuation remains heuristic.</small></details><details><summary>Estimate assumptions</summary><label><input type="checkbox" checked={deep} onChange={e=>{onEstimates?.([]);setDeep(e.target.checked)}}/> Deeper sampling (up to 12s response budget)</label><label><input type="checkbox" checked={future} onChange={e=>{onEstimates?.([]);setFuture(e.target.checked);if(!e.target.checked&&axis==='sizing'&&!premiumPreflop){setAxis('fold');setSweep(null)}}}/> Simulate future streets</label><p>Range buckets describe sampled holdings, not bluff intent. Draws and board nuts overlap made-hand buckets. Ace-high flush draws are not necessarily nut outs; missed draw is a conservative river proxy. Compare ranges with conditioning off to see the effect of the observed line. Response bars stop at the first opponent bet or raise. Preflop EV plays out legal reraises/calls/folds using a starting-hand continuation heuristic; postflop EV models further same-street folds, calls and raises with a fixed made-hand/draw/price policy. Future streets use a hero policy using small independent equity samples and pot odds and configured opponent policies, with only street-visible cards. Future Δ compares against immediate showdown; not optimal play. Future equity reweights live opponents by observed and simulated action likelihoods; unobserved seats use a strength proxy. Small inner samples are noisy and may fall back to uniform sampling if unsupported.</p></details></details></section>
}
