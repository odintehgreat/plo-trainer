import {useMemo,useState} from 'react'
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
 const available=forumHands.filter(c=>topic==='All topics'||c.topic===topic),selected=available.find(c=>c.id===id)??available[0]
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Study real forum hands ({forumHands.length})</summary>{open&&<>
 <p>{forumHands.length} published hands · {forumDecisionCount} action-time decisions. Choose a concept or a hand. These are selected examples, not a random sample or verified winning-player database.</p>
 <div className="control-row"><label>Concept <select aria-label="Forum case concept" value={topic} onChange={e=>{setTopic(e.target.value);setId('')}}>{['All topics',...topics].map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Hand <select aria-label="Forum case hand" value={selected.id} onChange={e=>setId(e.target.value)}>{available.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label></div>
 <ForumSpot key={selected.id} source={selected}/>
 </>}</details>
}
function ForumSpot({source}:{source:ForumHand}){
 const decisions=useMemo(()=>forumDecisions(source),[source]),[index,setIndex]=useState(decisions.length-1)
 const [style,setStyle]=useState<BotStyle>(source.style),[choice,setChoice]=useState<Action|null>(null),[reveal,setReveal]=useState(false),[outcome,setOutcome]=useState(false),[coach,setCoach]=useState(false)
 const d=decisions[index],{hand,history}=d,legal=actorLegal(hand.betting)!
 function reset(i:number){setIndex(i);setChoice(null);setReveal(false);setOutcome(false);setCoach(false)}
 const actions:Action[]=legal.check?['check']:['fold','call']
 if(legal.max!==null)actions.push(legal.aggressive)
 return <ChipDisplayContext.Provider value="bb"><h3>{source.title}</h3>
 <p>{source.date} · {source.source.includes('reddit.com')?'Reddit':'Two Plus Two'} · {source.topic}. {source.read} <a href={source.source} target="_blank" rel="noreferrer">Original discussion</a></p>
 <div className="control-row"><label>Decision <select aria-label="Forum case decision" value={index} onChange={e=>reset(Number(e.target.value))}>{decisions.map((d,i)=><option key={d.index} value={i}>{i+1}. {d.street}{i===decisions.length-1?' · featured':''}</option>)}</select></label>
 <label>Hypothetical opponents <select aria-label="Forum case villain" value={style} onChange={e=>setStyle(e.target.value as BotStyle)}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label></div>
 <PracticeTable hand={hand} history={history} manual={false}/>
 <div className="control-row" role="group" aria-label="Choose your action">{actions.map(a=><button key={a} type="button" aria-pressed={choice===a} onClick={()=>setChoice(a)}>{a[0].toUpperCase()+a.slice(1)}{a==='call'?' '+(legal.call/hand.betting.bigBlind).toFixed(2)+' BB':''}</button>)}</div>
 {choice&&<p>You chose <strong>{choice}</strong>. Compare the reasoning and original action; one result does not establish the best decision.</p>}
 <div className="control-row"><button type="button" onClick={()=>setCoach(v=>!v)}>{coach?'Hide Coach':'Show Coach'}</button><button type="button" onClick={()=>setReveal(v=>!v)}>{reveal?'Hide original choice':'Reveal original choice'}</button>{source.outcome&&<button type="button" onClick={()=>setOutcome(v=>!v)}>{outcome?'Hide reported result':'Reveal reported result'}</button>}</div>
 {coach&&<DecisionCoach key={source.id+':'+index+':'+style} hand={hand} history={history} style={style} overrides={{}}/>}
 {reveal&&<section aria-label="Original action and analysis"><p>{d.original?<>Original action: <strong>{d.original.action}{d.original.amount?' '+(d.original.amount/hand.betting.bigBlind).toFixed(2)+' BB added':''}</strong>.</>:'The accessible source stops at this decision; the original choice is unknown.'}</p>
 {index===decisions.length-1&&<><h4>Two strategic hypotheses to compare</h4><ul>{source.hypotheses.map(h=><li key={h}>{h}</li>)}</ul><small>Our teaching hypotheses, not quotations or verified consensus.</small></>}
 </section>}
 {outcome&&<p><strong>Reported result:</strong> {source.outcome}</p>}
 {!source.outcome&&<small>Outcome not established from the source excerpt. </small>}<small>Actual opponent holdings and outcomes never enter Coach. Player types here are hypothetical, and curated cases never enter empirical profile frequency estimates.</small>
 </ChipDisplayContext.Provider>
}
