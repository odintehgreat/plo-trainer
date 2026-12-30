import {useEffect,useRef,useState} from 'react'
import {botStyles,type BotStyle} from '../engine/bots'
import type {LeagueRequest} from '../engine/opponentLeague.worker'
import type {runLeagueMatch,pairedLeagueComparison} from '../engine/opponentLeague'

type Report=Omit<ReturnType<typeof runLeagueMatch>,'returns'>
type Result={request:LeagueRequest;rows:{focal:BotStyle;field:BotStyle|'Mixed';current:Report;baseline:Report;paired:ReturnType<typeof pairedLeagueComparison>}[];policySnapshot:string}
const fmt=(n:number)=>n.toFixed(1)
const interval=(n:number[]|null)=>n?n.map(fmt).join(' to '):'Insufficient deals'
export function OpponentLeaguePanel(){
 const [focal,setFocal]=useState<LeagueRequest['focal']>('Tight-passive'),[field,setField]=useState<LeagueRequest['field']>('All styles')
 const [size,setSize]=useState(2),[depth,setDepth]=useState(100),[deals,setDeals]=useState(60),[seed,setSeed]=useState(3791879511)
 const [auditSlice,setAuditSlice]=useState('Flop'),[hudPosition,setHudPosition]=useState('')
 const [rake,setRake]=useState(false),[frozen,setFrozen]=useState(true),[progress,setProgress]=useState<number|null>(null),[error,setError]=useState(''),[result,setResult]=useState<Result|null>(null),[focus,setFocus]=useState(0)
 const worker=useRef<Worker|null>(null)
 useEffect(()=>()=>worker.current?.terminate(),[])
 function stop(){worker.current?.terminate();worker.current=null;setProgress(null)}
 function start(){
  stop();setError('');setResult(null);setFocus(0);setHudPosition('');setAuditSlice('Flop')
  try{
   const w=new Worker(new URL('../engine/opponentLeague.worker.ts',import.meta.url),{type:'module'});worker.current=w;setProgress(0)
   w.onmessage=e=>{if(worker.current!==w)return;if(e.data.result){setResult(e.data.result);stop()}else if(e.data.error){setError(e.data.error);stop()}else setProgress(e.data.progress)}
   w.onerror=e=>{if(worker.current!==w)return;setError(e.message);stop()}
   w.postMessage({config:{tableSize:size,stackBB:depth,hands:deals*size,seed,...(rake?{rake:{fraction:.05,capBB:3}}:{})},focal,field,frozenField:frozen} satisfies LeagueRequest)
  }catch(e){setError(String(e));stop()}
 }
 const cells=(focal==='All styles'?7:1)*(field==='All styles'?7:1),row=result?.rows[focus]
 function exportReport(){if(!result)return;const href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=href;a.download='plometry-opponent-league.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}
 return <details><summary>Opponent league</summary><p>Compare the current player types against the previous frozen presets on identical deals, rotating the focal policy through every seat. Simulated chip return is not evidence of online profitability.</p>
 <fieldset disabled={progress!==null}><legend>Match configuration</legend>
 <div className="control-row">
 <label>Focal style <select aria-label="League focal style" value={focal} onChange={e=>setFocal(e.target.value as LeagueRequest['focal'])}>{['All styles',...botStyles].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Opposing field <select aria-label="League opposing field" value={field} onChange={e=>setField(e.target.value as LeagueRequest['field'])}>{['All styles',...(size>2?['Mixed']:[]),...botStyles].map(s=><option key={s}>{s}</option>)}</select></label></div>
 <div className="control-row"><label>Seats <select aria-label="League seats" value={size} onChange={e=>{const n=Number(e.target.value);setSize(n);if(n===2&&field==='Mixed')setField('All styles')}}>{[2,3,4,5,6,7,8,9,10].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Stack (BB) <select aria-label="League stack depth" value={depth} onChange={e=>setDepth(Number(e.target.value))}>{[25,50,100,200].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Independent deals <input aria-label="League independent deals" type="number" min={2} max={500} value={deals} onChange={e=>setDeals(Math.max(2,Math.min(500,Math.floor(Number(e.target.value)))))}/></label>
 <label>Seed <input aria-label="League seed" type="number" min={0} max={4294967295} value={seed} onChange={e=>setSeed(Math.max(0,Math.min(4294967295,Math.floor(Number(e.target.value)))))}/></label></div>
 <label><input type="checkbox" checked={frozen} onChange={e=>setFrozen(e.target.checked)}/> Use frozen opponent presets</label>
 <label><input type="checkbox" checked={rake} onChange={e=>setRake(e.target.checked)}/> Example rake: 5%, 3 BB cap, no flop no drop (accounting only)</label>
 <button type="button" onClick={start}>Run league ({(2*cells*deals*size).toLocaleString()} simulated hand replays)</button>
 </fieldset>
 {progress!==null&&<div className="control-row"><progress aria-label="League progress" value={progress} max={1}/><button type="button" onClick={stop}>Cancel league</button></div>}{error&&<p role="alert">{error}</p>}
 {result&&<section aria-label="Opponent league results"><p>{result.request.config.tableSize} seats · {result.request.config.stackBB} BB · {result.request.config.hands} replays per policy · {result.request.config.hands/result.request.config.tableSize} independent deals per matchup · {result.request.frozenField?'frozen':'current'} opposing field.</p>
 <div className="calibration-scroll"><table><thead><tr><th>Focal vs field</th><th>Current BB/100</th><th>Frozen BB/100</th><th>Paired change</th><th>Approx. 95% interval</th></tr></thead><tbody>{result.rows.map((r,i)=><tr key={i}><th scope="row"><button type="button" aria-pressed={i===focus} onClick={()=>setFocus(i)}>{r.focal} vs {r.field}</button></th><td>{fmt(r.current.bbPer100)}</td><td>{fmt(r.baseline.bbPer100)}</td><td>{fmt(r.paired.bbPer100)}</td><td>{interval(r.paired.interval95)}</td></tr>)}</tbody></table></div>
 {row&&<><h3>{row.focal} vs {row.field}: action audit</h3><p>Current wins ≥10 BB: {row.current.largeWins}; losses ≥10 BB: {row.current.largeLosses}. A losing hand is not automatically a mistake.</p>
 <div className="calibration-scroll"><table><thead><tr><th>Metric or opportunity</th><th>Current</th><th>Frozen</th></tr></thead><tbody>{Object.entries({...row.current.hud,...row.current.decisions}).map(([k,c])=>{const base=row.baseline.hud[k]??row.baseline.decisions[k];return <tr key={k}><th scope="row">{k}</th><td>{c.hits}/{c.opportunities}</td><td>{base?base.hits+'/'+base.opportunities:'—'}</td></tr>})}</tbody></table></div>
 <details><summary>HUD by position</summary><label>Position <select value={hudPosition} onChange={e=>setHudPosition(e.target.value)}><option value="">Choose position</option>{Object.keys(row.current.hudByPosition).map(p=><option key={p}>{p}</option>)}</select></label><div className="calibration-scroll"><table><thead><tr><th>Metric</th><th>Current</th><th>Frozen</th></tr></thead><tbody>{Object.entries(row.current.hudByPosition[hudPosition]??{}).map(([k,c])=>{const base=row.baseline.hudByPosition[hudPosition]?.[k];return <tr key={k}><th>{k}</th><td>{c.hits}/{c.opportunities}</td><td>{base?base.hits+'/'+base.opportunities:'—'}</td></tr>})}</tbody></table></div></details>
 <details><summary>Action distributions by context</summary><label>Street <select value={auditSlice} onChange={e=>setAuditSlice(e.target.value)}>{['Preflop','Flop','Turn','River'].map(s=><option key={s}>{s}</option>)}</select></label><p>Offline audit uses the acting player's own holding and action-time board. Rows overlap; fewer than 50 opportunities are exploratory. Full current and frozen distributions are in the JSON export.</p><div className="calibration-scroll"><table><thead><tr><th>Situation</th><th>Decisions</th>{['fold','check','call','bet','raise'].map(a=><th key={a}>{a}</th>)}</tr></thead><tbody>{Object.entries(row.current.contextual).filter(([k])=>k===auditSlice||k.startsWith(auditSlice+' | ')).sort(([a],[b])=>a.localeCompare(b)).map(([k,c])=><tr key={k}><th>{k}</th><td>{c.fold.opportunities}</td>{['fold','check','call','bet','raise'].map(a=><td key={a}>{c[a].hits}</td>)}</tr>)}</tbody></table></div></details>
 <details><summary>Return by position, starting hand and result type</summary>{([['Position',row.current.byPosition],['Starting hand',row.current.byStartingHand],['Result type',row.current.byExit]] as const).map(([title,values])=><div key={title} className="calibration-scroll"><h4>{title}</h4><table><thead><tr><th>Situation</th><th>Hands</th><th>Net BB</th></tr></thead><tbody>{Object.entries(values).map(([k,r])=><tr key={k}><th scope="row">{k}</th><td>{r.hands}</td><td>{fmt(r.netBB)}</td></tr>)}</tbody></table></div>)}</details></>}
 <button type="button" onClick={exportReport}>Export league report (JSON)</button>
 <small>Intervals cluster the duplicate seat replays by deal. Matchups sharing a seed are dependent; sparse results are exploratory.</small>
 </section>}
 </details>
}
