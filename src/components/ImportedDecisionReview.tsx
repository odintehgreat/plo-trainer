import {useState,useMemo} from 'react'
import {importedCheckpoint,type ImportedHand} from '../engine/handHistory'
import {actorLegal,botStyles,type BotStyle} from '../engine/bots'
import {DecisionCoach} from './DecisionCoach'
import {PracticeTable} from './PracticeTable'
import {earlierResponse,legalClasses} from '../engine/empiricalFit'
import type {Action} from '../engine/betting'
import {ChipDisplayContext} from './ChipDisplayContext'
export function ImportedDecisionReview({hands}:{hands:ImportedHand[]}){
 const candidates=hands.filter(h=>h.hero!==undefined&&h.players.some(p=>p.seat===h.hero&&p.cards?.length===4)&&h.moves.some(m=>m.seat===h.hero))
 const [id,setId]=useState(''),[index,setIndex]=useState(-1),[style,setStyle]=useState<BotStyle>('Balanced'),[open,setOpen]=useState(false),[reveal,setReveal]=useState(false)
 const h=candidates.find(h=>h.id===id)??candidates.at(-1)
 if(!h)return null
 const moves=h.moves.flatMap((m,i)=>m.seat===h.hero?[{m,i}]:[])
 const decision=moves.find(x=>x.i===index)??moves[0]
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Coach an imported decision</summary>{open&&<><p>Review the original public position before acting, with all later cards and opposing hands hidden. Select a hypothetical opponent type; this is not a claim that the real players used that policy.</p><div className="control-row"><label>Hand <select aria-label="Imported decision hand" value={h.id} onChange={e=>{setId(e.target.value);setIndex(-1);setReveal(false)}}>{candidates.slice().reverse().map(h=><option key={h.id} value={h.id}>{h.id} · {h.players.length} seats</option>)}</select></label><label>Decision <select aria-label="Imported decision" value={decision.i} onChange={e=>{setIndex(Number(e.target.value));setReveal(false)}}>{moves.map(({m,i},n)=><option key={i} value={i}>{n+1}. {m.street}</option>)}</select></label><label>Hypothetical opponents <select value={style} onChange={e=>setStyle(e.target.value as BotStyle)}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label></div>
 <ImportedSpot key={h.id+':'+decision.i+':'+style} history={h} index={decision.i} style={style} hands={hands}/>
 <button type="button" onClick={()=>setReveal(v=>!v)}>{reveal?'Hide original choice':'Reveal original choice'}</button>{reveal&&<p>Original action: {decision.m.action} {decision.m.amount?(decision.m.amount/h.blinds.big).toFixed(2)+' BB added':''}. The original player's choice is an observation, not necessarily the best play.</p>}</>}</details>
}
function ImportedSpot({history,index,style,hands}:{history:ImportedHand;index:number;style:BotStyle;hands:ImportedHand[]}){
 const checkpoint=useMemo(()=>importedCheckpoint(history,index),[history,index])
 return <ChipDisplayContext.Provider value="bb"><PracticeTable hand={checkpoint.hand} history={checkpoint.history} manual={false}/><EarlierEvidence hands={hands} target={history} checkpoint={checkpoint}/><DecisionCoach hand={checkpoint.hand} history={checkpoint.history} style={style} overrides={{}}/><small>Real preceding actions are shown, but not treated as simulated bot likelihood observations. No showdown information enters Coach.</small></ChipDisplayContext.Provider>
}

function EarlierEvidence({hands,target,checkpoint}:{hands:ImportedHand[];target:ImportedHand;checkpoint:ReturnType<typeof importedCheckpoint>}){
 const [open,setOpen]=useState(false),[choice,setChoice]=useState('')
 const state=checkpoint.hand.betting,legal=actorLegal(state)!
 const options:{id:string;label:string;action:Action;amount:number}[]=legal.check?[{id:'check',label:'Check',action:'check',amount:0}]:[{id:'call',label:'Call '+(legal.call/state.bigBlind).toFixed(2)+' BB',action:'call',amount:legal.call}]
 if(legal.max!==null){if(legal.min!==legal.max)options.push({id:'min',label:'Minimum '+legal.aggressive,action:legal.aggressive,amount:legal.min!});options.push({id:'pot',label:'Pot / max '+legal.aggressive,action:legal.aggressive,amount:legal.max})}
 const selected=options.find(o=>o.id===choice)??options.at(-1)!
 // Only run on demand; changing the hypothetical decision does not change history or Coach.
 const evidence=useMemo(()=>open?earlierResponse(hands,target,state,selected.action,selected.amount):null,[open,hands,target,state,selected.action,selected.amount])
 const best=evidence?legalClasses(evidence.features).reduce((a,b)=>evidence.individual.actions[a]>=evidence.individual.actions[b]?a:b):null
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Earlier-history opponent evidence</summary>{open&&<><label>Hypothetical action <select aria-label="Earlier-history hypothetical action" value={selected.id} onChange={e=>setChoice(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
 {evidence?<><p>{evidence.features.alias} · {evidence.features.street} · {evidence.features.price} price · {evidence.earlierHands} strictly earlier hands.</p>{best&&evidence.individual.playerN>=20&&evidence.individual.actions[best]>=.65?<p><strong>Earlier-history tendency:</strong> This player often {best==='aggression'?'takes the aggressive action':best==='call'?'calls':best==='fold'?'folds':'checks'} in comparable spots. Consider this when choosing whether to put more money in.</p>:<p>Not enough strong comparable player evidence for a specific recommendation.</p>}
 <div className="calibration-scroll"><table><thead><tr><th>Potential response</th><th>Pool estimate</th><th>Player estimate</th></tr></thead><tbody>{legalClasses(evidence.features).map(a=><tr key={a}><th scope="row">{a}</th><td>{Math.round(100*evidence.pooled.actions[a])}%</td><td>{Math.round(100*evidence.individual.actions[a])}%</td></tr>)}</tbody></table></div><small>Exact-context counts: {evidence.pooled.contextN} pool, {evidence.individual.playerN} player. Predicts the immediate next actor only, not joint fold equity, and is not part of modeled EV.</small></>:<p>No earlier dated training hands or discretionary same-street response after this action.</p>}</>}</details>
}
