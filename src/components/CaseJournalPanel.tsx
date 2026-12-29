import {useState} from 'react'
import {journalSummary,type CaseAttempt} from '../engine/caseJournal'
import type {BotStyle} from '../engine/bots'
export function CaseJournalPanel({rows,onRetry,onClear}:{rows:CaseAttempt[];onRetry:(a:CaseAttempt,style:BotStyle)=>void;onClear:()=>void}){
 const [confirm,setConfirm]=useState(false)
 const {unique,concepts,queue}=journalSummary(rows)
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,attempts:rows},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='plometry-case-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <details><summary>My case-study journal ({rows.length})</summary>
 <p>{rows.length} recorded attempts · {unique} distinct decisions · {queue.length} marked for retry. Confidence and self-selected review flags guide the queue; original actions, outcomes and model recommendations are not grades.</p>
 {!rows.length?<p>Choose a legal action on a case below, optionally rate your confidence, then record the decision.</p>:<>
 <div className="calibration-scroll"><table><thead><tr><th>Concept</th><th>Attempts</th><th>Distinct decisions</th><th>Low confidence</th><th>Marked review</th><th>Without reveals</th></tr></thead><tbody>{concepts.map(c=><tr key={c.concept}><th scope="row">{c.concept}</th><td>{c.attempts}</td><td>{c.unique}</td><td>{c.low}</td><td>{c.review}</td><td>{c.independent}</td></tr>)}</tbody></table></div>
 <h4>Retry queue</h4>{!queue.length?<p>No cases currently flagged for retry.</p>:queue.slice(0,10).map(q=><div key={q.attempt.caseId+':'+q.attempt.moveIndex} className="control-row"><span>{q.title} · {q.concept} · {q.attempt.review?'Marked for review':'Low confidence'}</span><button type="button" onClick={()=>onRetry(q.attempt,q.nextStyle)}>Retry vs {q.nextStyle}</button></div>)}
 <small>Revisit a decision under a different hypothetical opponent. Record a new attempt without low confidence or a review flag to clear it from the queue.</small>
 <details><summary>Recent attempts</summary>{rows.slice(-30).reverse().map((a,i)=><div key={i}><p>{a.at.slice(0,10)} · {a.caseId} · {a.style} · {a.action} · {a.confidence??'Not rated'}{a.assisted?' · after reveal':''}{a.review?' · review':''}</p><button type="button" onClick={()=>onRetry(a,a.style)}>Revisit decision</button></div>)}</details>
 <div className="control-row"><button type="button" onClick={download}>Export case journal (JSON)</button><button type="button" onClick={()=>setConfirm(v=>!v)}>{confirm?'Cancel clear':'Clear case journal'}</button>{confirm&&<button type="button" onClick={()=>{onClear();setConfirm(false)}}>Confirm clear journal</button>}</div></>}
 </details>
}
