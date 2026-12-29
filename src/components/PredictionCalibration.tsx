import {observePrediction,predictionCalibration,responseActions,type ReliabilityBin} from '../engine/predictionCalibration'
import type {Checkpoint} from '../engine/counterfactual'
import type {ArchivedHand} from '../engine/sessionArchive'
import type {BotMove} from '../engine/bots'
import {seatName} from '../engine/scenario'
const pct=(n:number)=>Math.round(n*100)+'%'
export function PredictionReview({checkpoint,history}:{checkpoint:Checkpoint;history:BotMove[]}){
 const rows=observePrediction(checkpoint,history),p=checkpoint.prediction
 if(!p||!rows?.length)return <p className="calibration-note">No matching pre-action prediction was recorded for this decision.</p>
 return <details className="prediction-review"><summary>Recorded predictions vs. actual responses</summary>
 <p>{Math.round(p.effectiveSamples)} effective samples / {p.proposals} proposals{p.effectiveSamples<200?' · low support':''} · {p.settings.infer?'Action-conditioned':'Unconditioned'} · {p.settings.future?'Future streets':'Showdown only'}</p>
 <div className="calibration-scroll"><table><thead><tr><th>Opponent</th><th>Chance to act</th>{responseActions.map(a=><th key={a}>{a}</th>)}<th>Actual</th><th>Effective samples</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{seatName(checkpoint.hand.scenario,r.id)}</td><td>{pct(r.reached)}</td>{responseActions.map(a=><td key={a}>{r.reached>0?pct(r.probabilities[a]):'—'}</td>)}<td>{r.actual??'Not reached'}</td><td>{Math.round(r.effectiveSamples)}</td></tr>)}</tbody></table></div>
 <small>First response before or including the first opposing bet/raise. Probabilities are conditional on that seat acting; an opening bet counts as aggression (raise). Later actions are not scored.</small></details>
}
function Bins({label,rows}:{label:string;rows:ReliabilityBin[]}){
 return <><h5>{label}</h5><table><thead><tr><th>Probability band</th><th>Count</th><th>Predicted</th><th>Observed</th></tr></thead><tbody>{rows.filter(b=>b.count).map(b=><tr key={b.low}><td>{pct(b.low)}–{pct(b.high)}</td><td>{b.count}</td><td>{pct(b.predicted/b.count)}</td><td>{pct(b.observed/b.count)}</td></tr>)}</tbody></table></>
}
export function PredictionCalibration({hands}:{hands:ArchivedHand[]}){
 const groups=predictionCalibration(hands)
 return <details className="analysis-section"><summary>Prediction calibration</summary><p>Recorded predictions compared with completed simulated hands, grouped by street and starting table size. Lower Brier error is better (reach: 0–1; action: 0–2). Small samples are noisy; not a measure of optimal play or real-world opponents.</p>
 {groups.length===0&&<p>No completed decisions yet.</p>}{groups.map(g=><details key={g.street+g.tableSize}><summary>{g.street} · {g.tableSize} players · {g.actionCount} scored responses</summary><p>{g.decisions-g.missing}/{g.decisions} decisions recorded · {g.lowSupport} low-support decisions · {g.reached}/{g.opportunities} seats acted · {g.reached-g.actionCount} reached without supported conditional predictions.</p><p>Reach Brier: {g.reachBrier?.toFixed(3)??'—'} · Action Brier: {g.actionBrier?.toFixed(3)??'—'}</p>
 {g.actionCount>0&&<table><thead><tr><th>Action</th><th>Expected count</th><th>Observed count</th></tr></thead><tbody>{responseActions.map(a=><tr key={a}><td>{a}</td><td>{g.actions[a].predicted.toFixed(1)}</td><td>{g.actions[a].actual}</td></tr>)}</tbody></table>}
 {g.opportunities>0&&<details><summary>Reliability bins</summary><Bins label="Chance to act" rows={g.reachBins}/>{g.actionCount>0&&responseActions.map(a=><Bins key={a} label={a} rows={g.actions[a].bins}/>)}</details>}</details>)}</details>
}
