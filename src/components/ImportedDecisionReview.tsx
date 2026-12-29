import {useState} from 'react'
import {importedCheckpoint,type ImportedHand} from '../engine/handHistory'
import {botStyles,type BotStyle} from '../engine/bots'
import {DecisionCoach} from './DecisionCoach'
import {PracticeTable} from './PracticeTable'
import {ChipDisplayContext} from './ChipDisplayContext'
export function ImportedDecisionReview({hands}:{hands:ImportedHand[]}){
 const candidates=hands.filter(h=>h.hero!==undefined&&h.players.some(p=>p.seat===h.hero&&p.cards?.length===4)&&h.moves.some(m=>m.seat===h.hero))
 const [id,setId]=useState(''),[index,setIndex]=useState(-1),[style,setStyle]=useState<BotStyle>('Balanced'),[open,setOpen]=useState(false),[reveal,setReveal]=useState(false)
 const h=candidates.find(h=>h.id===id)??candidates.at(-1)
 if(!h)return null
 const moves=h.moves.flatMap((m,i)=>m.seat===h.hero?[{m,i}]:[])
 const decision=moves.find(x=>x.i===index)??moves[0]
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Coach an imported decision</summary>{open&&<><p>Review the original public position before acting, with all later cards and opposing hands hidden. Select a hypothetical opponent type; this is not a claim that the real players used that policy.</p><div className="control-row"><label>Hand <select aria-label="Imported decision hand" value={h.id} onChange={e=>{setId(e.target.value);setIndex(-1);setReveal(false)}}>{candidates.slice().reverse().map(h=><option key={h.id} value={h.id}>{h.id} · {h.players.length} seats</option>)}</select></label><label>Decision <select aria-label="Imported decision" value={decision.i} onChange={e=>{setIndex(Number(e.target.value));setReveal(false)}}>{moves.map(({m,i},n)=><option key={i} value={i}>{n+1}. {m.street}</option>)}</select></label><label>Hypothetical opponents <select value={style} onChange={e=>setStyle(e.target.value as BotStyle)}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label></div>
 <ImportedSpot key={h.id+':'+decision.i+':'+style} history={h} index={decision.i} style={style}/>
 <button type="button" onClick={()=>setReveal(v=>!v)}>{reveal?'Hide original choice':'Reveal original choice'}</button>{reveal&&<p>Original action: {decision.m.action} {decision.m.amount?(decision.m.amount/h.blinds.big).toFixed(2)+' BB added':''}. The original player's choice is an observation, not necessarily the best play.</p>}</>}</details>
}
function ImportedSpot({history,index,style}:{history:ImportedHand;index:number;style:BotStyle}){
 const checkpoint=importedCheckpoint(history,index)
 return <ChipDisplayContext.Provider value="bb"><PracticeTable hand={checkpoint.hand} history={checkpoint.history} manual={false}/><DecisionCoach hand={checkpoint.hand} history={checkpoint.history} style={style} overrides={{}}/><small>Real preceding actions are shown, but not treated as simulated bot likelihood observations. No showdown information enters Coach.</small></ChipDisplayContext.Provider>
}
