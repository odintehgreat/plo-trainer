import {useState} from 'react'
import {buildRiverRaiseCase,riverRaiseCase} from '../engine/forumCases'
import {botStyles,type BotStyle} from '../engine/bots'
import {ChipDisplayContext} from './ChipDisplayContext'
import {PracticeTable} from './PracticeTable'
import {DecisionCoach} from './DecisionCoach'
export function ForumCaseLab(){
 const [open,setOpen]=useState(false),[style,setStyle]=useState<BotStyle>('Balanced')
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Study a real forum hand: river raise</summary>{open&&<ForumSpot style={style} setStyle={setStyle}/>}</details>
}
function ForumSpot({style,setStyle}:{style:BotStyle;setStyle:(s:BotStyle)=>void}){
 const {hand,history}=buildRiverRaiseCase()
 return <ChipDisplayContext.Provider value="bb"><h3>{riverRaiseCase.title}</h3><p>{riverRaiseCase.note} <a href={riverRaiseCase.source} target="_blank" rel="noreferrer">Original discussion</a></p><label>Hypothetical villain <select aria-label="Forum case villain" value={style} onChange={e=>setStyle(e.target.value as BotStyle)}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label><PracticeTable hand={hand} history={history} manual={false}/><DecisionCoach hand={hand} history={history} style={style} overrides={{}}/><small>Compare how Coach evaluates the same price under different assumed player types. The actual opponent's hidden cards and outcome are unknown; this case is excluded from empirical frequency reports.</small></ChipDisplayContext.Provider>
}
