import {adaptiveDrill} from '../engine/adaptiveDrill'
import {PracticeTable} from './PracticeTable'
import {DecisionQuiz} from './DecisionQuiz'
import {DecisionCoach} from './DecisionCoach'
import {actorLegal} from '../engine/bots'
import {HandReview} from './HandReview'
import type {Checkpoint} from '../engine/counterfactual'
import type {decisionFeedback} from '../engine/decisionFeedback'
import {useState} from 'react'
type Prediction={choice:string;reason:string;street:string;seed:number|null;decision:number}
type Feedback=NonNullable<ReturnType<typeof decisionFeedback>>&{street:string;checkpoint?:Checkpoint}
const feedbackKey='plometry.feedback.v1'
function readFeedback():Feedback[]{try{const x=JSON.parse(localStorage.getItem(feedbackKey)??'[]');return Array.isArray(x)?x:[]}catch{return []}}
export function recordFeedback(f:Feedback){try{localStorage.setItem(feedbackKey,JSON.stringify([...readFeedback(),f].slice(-200)))}catch{/* optional local history */}}
const key='plometry.learning.v1'
function read():Prediction[]{try{const data=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(data)?data:[]}catch{return []}}
export function recordPrediction(p:Prediction){try{localStorage.setItem(key,JSON.stringify([...read(),p].slice(-200)))}catch{/* Practice remains usable when storage is unavailable. */}}
export function LearningJournal(){
 const [rows,setRows]=useState(read)
 const [feedback,setFeedback]=useState(readFeedback)
 const [drill,setDrill]=useState<Feedback|null>(null)
 const [fresh,setFresh]=useState<ReturnType<typeof adaptiveDrill>>(null)
 const [freshId,setFreshId]=useState(0)
 const [freshError,setFreshError]=useState('')
 const targets=feedback.filter(f=>f.separated&&f.checkpoint).sort((a,b)=>b.gap-a.gap).slice(0,5)
 return <details className="analysis-section" onToggle={e=>{if(e.currentTarget.open){setRows(read());setFeedback(readFeedback())}}}><summary>Learning journal</summary><p>Modeled decisions: {feedback.length} · clearly lower EV choices: {feedback.filter(f=>f.separated).length}</p>{['Preflop','Flop','Turn','River'].map(street=>{const group=feedback.filter(f=>f.street===street);return group.length?<p key={street}>{street}: {group.filter(f=>f.separated).length}/{group.length} clearly lower EV · average modeled gap {(group.reduce((n,f)=>n+f.gap,0)/group.length).toFixed(1)} chips</p>:null})}{targets.length>0&&<details><summary>Targeted drills</summary>{targets.map((f,i)=><button key={i} type="button" onClick={()=>{setDrill(f);setFresh(null);setFreshError('')}}>{f.street} · drill {i+1}</button>)}{drill?.checkpoint&&<><button type="button" onClick={()=>setDrill(null)}>Close drill</button><button type="button" onClick={()=>{const next=adaptiveDrill(drill.checkpoint!,Math.floor(Math.random()*4294967296));setFresh(next);setFreshId(n=>n+1);setFreshError(next?'':'No matching street found; try again.')}}>Fresh {drill.street} drill</button>{freshError&&<p role="status">{freshError}</p>}{fresh&&<section key={freshId}><PracticeTable hand={fresh.hand} history={fresh.history} manual={false}/><DecisionQuiz hand={fresh.hand} amount={actorLegal(fresh.hand.betting)?.min??0}><DecisionCoach {...fresh}/></DecisionQuiz></section>}<HandReview key={targets.indexOf(drill)} checkpoints={[drill.checkpoint]} originalStack={drill.checkpoint.hand.betting.players.find(p=>p.id===drill.checkpoint!.hand.scenario.heroId)!.remaining}/></>}</details>}<small>Only decisions with separated model estimates are recorded; not a solver grade.</small><p>Review your last 200 committed predictions and reasoning. These are not graded; compare your reasoning with the coach at the original decision.</p><button type="button" onClick={()=>setRows(read())}>Refresh journal</button>{rows.slice().reverse().map((p,i)=><section key={i}><strong>{p.street} · {p.choice}</strong><p>{p.reason}</p><small>Seed {p.seed} · decision {p.decision}</small></section>)}</details>
}
