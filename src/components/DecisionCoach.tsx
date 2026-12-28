import {useEquity} from '../hooks/useEquity'
import {publicEquityScenario,callEV} from '../engine/coaching'
import {actorLegal} from '../engine/bots'
import {pot} from '../engine/betting'
import type {ManualHand} from '../engine/manualHand'
export function DecisionCoach({hand}:{hand:ManualHand}){
 const id=hand.scenario.heroId
 const scenario=publicEquityScenario(hand,id)
 const calculation=useEquity(scenario,5000)
 const legal=actorLegal(hand.betting)
 const equity=calculation.result?.equity.players[scenario.seats.findIndex(s=>s.id===id)]?.equity
 const call=legal?.call??0
 const hero=hand.betting.players.find(p=>p.id===id)!
 const capped=hand.betting.players.some(p=>p.total>hero.total+call)
 const ev=equity===undefined?undefined:callEV(equity,pot(hand.betting),call)
 const uncertainty=calculation.result?.equity.exact?0:Math.sqrt(Math.log(40)/(2*(calculation.result?.equity.runouts??5000)))
 const margin=uncertainty*(pot(hand.betting)+call)
 return <section className="analysis-section" aria-label="Decision coach"><h3>Decision coach</h3>
 {calculation.error?<p role="alert">{calculation.error} <button onClick={calculation.restart}>Retry</button></p>:equity===undefined?<p>Estimating equity against unknown hands…</p>:<><p>Estimated showdown equity: <strong>{(equity*100).toFixed(1)}%</strong> · uniform random live opponents</p>
 {call>0&&ev!==undefined&&!capped?<><p>Call EV: {ev.toFixed(2)} chips · Fold EV: 0 (from this decision onward)</p><p><strong>{ev>margin?'Call is favored in this simplified model.':ev< -margin?'Fold is favored in this simplified model.':'Call and fold are close within sampling uncertainty.'}</strong> What stronger or weaker hands would an opponent take this line with?</p></>:call>0?<p>Side-pot eligibility differs; whole-pot call EV is not reliable here.</p>:<p>Checking costs nothing. Consider betting for value or to deny equity, but ask which worse hands call and which better hands fold. No bet EV is estimated yet.</p>}
 </>}
 <p>Assumptions: only your cards and public board are known; opponents are uniformly random, not conditioned on their actions. Call EV assumes no further contributions, full equity realization and eligibility for the entire pot. This is a baseline, not optimal strategy.</p></section>
}
