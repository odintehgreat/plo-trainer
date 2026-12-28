import {explainDecision,type ExplainableEstimate} from '../engine/decisionExplanation'
import {projectCall} from '../engine/callProjection'
import {seatName} from '../engine/scenario'
import type {ManualHand} from '../engine/manualHand'
import {useChipDisplay} from './ChipDisplayContext'
export function DecisionExplanation({rows,hand,equity}:{rows:ExplainableEstimate[];hand:ManualHand;equity?:number}){
 const comparison=explainDecision(rows)
 const {format,amount}=useChipDisplay(hand.betting.bigBlind)
 if(!comparison)return null
 const {best,other,separated,gap,drivers,opponent}=comparison
 const action=(r:ExplainableEstimate)=>r.action+(['bet','raise','call'].includes(r.action)?' '+format(r.risk):'')
 const signed=(n:number)=> (n>0?'+':'')+amount(n,2)
 const projection=projectCall(hand.betting)
 const keyDriver=drivers.find(d=>d.delta>0.005)
 return <section className="decision-explanation" aria-label="Decision comparison">
 <p><strong>{separated?'Why the model favors':'Highest estimate, not a clear recommendation'}: {action(best)}</strong> vs {action(other)} · {signed(gap)}{comparison.comparison?.paired&&<> ±{amount(comparison.comparison.margin)} <small>paired gap margin</small></>}</p>
 {keyDriver&&<p>Largest positive modeled difference: {keyDriver.label.toLowerCase()} ({signed(keyDriver.delta)}).</p>}
 {opponent&&<p>{seatName(hand.scenario,opponent.id)}: {opponent.action} occurs in {Math.round(opponent.best*100)}% vs {Math.round(opponent.other*100)}% of simulations, including whether that seat is reached.</p>}
 {projection?.ineligibleTotal? <p>Calling can win {amount(projection.eligibleTotal)} of {amount(projection.total)} in the matched-bets scenario. Whole-field equity alone does not price this call.</p>:equity!==undefined?<p>Whole-field showdown equity: {(equity*100).toFixed(1)}%; response EV also includes fold and aggression outcomes.</p>:null}
 <details><summary>EV difference breakdown</summary><table><thead><tr><th>Modeled outcome</th><th>EV difference</th></tr></thead><tbody>{drivers.map(d=><tr key={d.key}><td>{d.label}</td><td>{signed(d.delta)}</td></tr>)}</tbody></table><small>Differences add to the estimated EV gap (rounding aside). Contested showdown includes side-pot settlement, net wager cost and opponent responses. These are simulated contributions, not isolated causal effects or confidence intervals for each factor.</small></details>
 {comparison.comparison?.paired&&<details><summary>Paired action confidence</summary><table><thead><tr><th>Against {action(best)}</th><th>EV lead</th><th>Paired margin</th></tr></thead><tbody>{comparison.alternatives.map(({row,comparison:c})=><tr key={row.action+row.risk}><td>{action(row)}</td><td>{signed(best.ev-row.ev)}</td><td>{c?.paired?'±'+amount(c.margin):'Unavailable'}</td></tr>)}</tbody></table><small>Shared simulated deals; conservative simultaneous normal sampling margins (three standard errors for multiple comparisons). All evaluated alternatives must be separated before highlighting an action. Adaptive sampling and model assumptions limit confidence.</small></details>}
 {!separated&&<small>At least one alternative is not clearly separated; consider the choices rather than treating the lead as certain.</small>}
 </section>
}
