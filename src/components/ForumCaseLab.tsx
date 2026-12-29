import {CaseJournalPanel} from './CaseJournalPanel'
import {appendCaseAttempt,caseJournalKey,readCaseJournal,type CaseAttempt,type Confidence} from '../engine/caseJournal'
import {useState} from 'react'
import {forumDecisions,forumHands,type ForumHand} from '../engine/forumCases'
import {actorLegal,botStyles,type BotStyle} from '../engine/bots'
import {ChipDisplayContext} from './ChipDisplayContext'
import {PracticeTable} from './PracticeTable'
import {DecisionCoach} from './DecisionCoach'
import type {Action} from '../engine/betting'

const topics=[...new Set(forumHands.map(c=>c.topic))].sort()
const forumDecisionCount=forumHands.reduce((n,c)=>n+forumDecisions(c).length,0)
export function ForumCaseLab(){
 const [open,setOpen]=useState(false),[topic,setTopic]=useState('All topics'),[id,setId]=useState(forumHands[0].id)
 const [attempts,setAttempts]=useState(()=>{try{return readCaseJournal(localStorage.getItem(caseJournalKey))}catch{return []}}),[journalError,setJournalError]=useState('')
 const [retry,setRetry]=useState<{attempt:CaseAttempt;style:BotStyle;nonce:number}|null>(null)
 function persist(next:CaseAttempt[]){try{localStorage.setItem(caseJournalKey,JSON.stringify({version:1,attempts:next}));setAttempts(next);setJournalError('');return true}catch{setJournalError('Could not save the decision journal in this browser.');return false}}
 function record(a:CaseAttempt){try{return persist(appendCaseAttempt(attempts,a))}catch(e){setJournalError(String(e));return false}}
 function startRetry(a:CaseAttempt,style:BotStyle){setTopic('All topics');setId(a.caseId);setRetry(r=>({attempt:a,style,nonce:(r?.nonce??0)+1}))}
 const available=forumHands.filter(c=>topic==='All topics'||c.topic===topic),selected=available.find(c=>c.id===id)??available[0]
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Study real forum hands ({forumHands.length})</summary>{open&&<>
 <p>{forumHands.length} published hands · {forumDecisionCount} action-time decisions. Choose a concept or a hand. These are selected examples, not a random sample or verified winning-player database.</p>
 <CaseJournalPanel rows={attempts} onRetry={startRetry} onClear={()=>persist([])}/>{journalError&&<p role="alert">{journalError}</p>}
 <div className="control-row"><label>Concept <select aria-label="Forum case concept" value={topic} onChange={e=>{setTopic(e.target.value);setId('');setRetry(null)}}>{['All topics',...topics].map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Hand <select aria-label="Forum case hand" value={selected.id} onChange={e=>{setId(e.target.value);setRetry(null)}}>{available.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label></div>
 <ForumSpot key={selected.id+':'+(retry?.nonce??0)} source={selected} initialMove={retry?.attempt.caseId===selected.id?retry.attempt.moveIndex:undefined} initialStyle={retry?.attempt.caseId===selected.id?retry.style:undefined} onRecord={record}/>
 </>}</details>
}
function ForumSpot({source,initialMove,initialStyle,onRecord}:{source:ForumHand;initialMove?:number;initialStyle?:BotStyle;onRecord:(a:CaseAttempt)=>boolean}){
 const decisions=forumDecisions(source),[index,setIndex]=useState(()=>initialMove===undefined?decisions.length-1:Math.max(0,decisions.findIndex(d=>d.index===initialMove)))
 const [style,setStyle]=useState<BotStyle>(initialStyle??source.style),[choice,setChoice]=useState<Action|null>(null),[reveal,setReveal]=useState(false),[outcome,setOutcome]=useState(false),[coach,setCoach]=useState(false)
 const [confidence,setConfidence]=useState<Confidence|null>(null),[review,setReview]=useState(false),[assisted,setAssisted]=useState(false),[saved,setSaved]=useState(false)
 const d=decisions[index],{hand,history}=d,legal=actorLegal(hand.betting)!
 function reset(i:number){setIndex(i);setChoice(null);setReveal(false);setOutcome(false);setCoach(false);setConfidence(null);setReview(false);setAssisted(false);setSaved(false)}
 const actions:Action[]=legal.check?['check']:['fold','call']
 if(legal.max!==null)actions.push(legal.aggressive)
 return <ChipDisplayContext.Provider value="bb"><h3>{source.title}</h3>
 <p>{source.date} · {source.source.includes('reddit.com')?'Reddit':'Two Plus Two'} · {source.topic}. {source.read} <a href={source.source} target="_blank" rel="noreferrer">Original discussion</a></p>
 <div className="control-row"><label>Decision <select aria-label="Forum case decision" value={index} onChange={e=>reset(Number(e.target.value))}>{decisions.map((d,i)=><option key={d.index} value={i}>{i+1}. {d.street}{i===decisions.length-1?' · featured':''}</option>)}</select></label>
 <label>Hypothetical opponents <select aria-label="Forum case villain" value={style} onChange={e=>{setStyle(e.target.value as BotStyle);setChoice(null);setSaved(false);setConfidence(null);setReview(false)}}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label></div>
 <PracticeTable hand={hand} history={history} manual={false}/>
 <div className="control-row" role="group" aria-label="Choose your action">{actions.map(a=><button key={a} type="button" aria-pressed={choice===a} onClick={()=>{setChoice(a);if(a!==choice)setSaved(false)}}>{a[0].toUpperCase()+a.slice(1)}{a==='call'?' '+(legal.call/hand.betting.bigBlind).toFixed(2)+' BB':''}</button>)}</div>
 {choice&&<><p>You chose <strong>{choice}</strong>. Compare the reasoning and original action; one result does not establish the best decision.</p><div className="control-row"><label>Confidence <select aria-label="Case decision confidence" value={confidence??''} onChange={e=>{setConfidence((e.target.value||null) as Confidence|null);setSaved(false)}}><option value="">Not rated</option>{['Low','Medium','High'].map(c=><option key={c}>{c}</option>)}</select></label><label><input type="checkbox" checked={review} onChange={e=>{setReview(e.target.checked);setSaved(false)}}/> Revisit this decision</label><button type="button" disabled={saved} onClick={()=>setSaved(onRecord({caseId:source.id,moveIndex:d.index,style,action:choice,confidence,review,assisted,at:new Date().toISOString()}))}>{saved?'Decision recorded':'Record decision'}</button></div>{assisted&&<small>Recorded as after viewing guidance or a reveal.</small>}</>}
 <div className="control-row"><button type="button" onClick={()=>{if(!coach)setAssisted(true);setCoach(v=>!v)}}>{coach?'Hide Coach':'Show Coach'}</button><button type="button" onClick={()=>{if(!reveal)setAssisted(true);setReveal(v=>!v)}}>{reveal?'Hide original choice':'Reveal original choice'}</button>{source.outcome&&<button type="button" onClick={()=>{if(!outcome)setAssisted(true);setOutcome(v=>!v)}}>{outcome?'Hide reported result':'Reveal reported result'}</button>}</div>
 {coach&&<DecisionCoach key={source.id+':'+index+':'+style} hand={hand} history={history} style={style} overrides={{}}/>}
 {reveal&&<section aria-label="Original action and analysis"><p>{d.original?<>Original action: <strong>{d.original.action}{d.original.amount?' '+(d.original.amount/hand.betting.bigBlind).toFixed(2)+' BB added':''}</strong>.</>:'The accessible source stops at this decision; the original choice is unknown.'}</p>
 {index===decisions.length-1&&<><h4>Two strategic hypotheses to compare</h4><ul>{source.hypotheses.map(h=><li key={h}>{h}</li>)}</ul><small>Our teaching hypotheses, not quotations or verified consensus.</small></>}
 </section>}
 {outcome&&<p><strong>Reported result:</strong> {source.outcome}</p>}
 {!source.outcome&&<small>Outcome not established from the source excerpt. </small>}<small>Actual opponent holdings and outcomes never enter Coach. Player types here are hypothetical, and curated cases never enter empirical profile frequency estimates.</small>
 </ChipDisplayContext.Provider>
}
