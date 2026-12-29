import {archetypeNotes} from '../engine/regPolicy'
import type {OpponentProfile} from '../engine/opponentContext'
import type {HandEvidence} from '../engine/responseHandEvidence'
import type {Count} from '../engine/hudStats'
import {sizingBiasFor} from '../engine/actionPolicy'
import {meanSizing} from '../engine/sizingStats'

const pct=(n:number)=>Math.round(n*100)+'%'
const rate=(c:Count|undefined)=>c?.opportunities?pct(c.hits/c.opportunities)+' ('+c.hits+'/'+c.opportunities+')':'— (0 opportunities)'
export function OpponentProfileSnapshot({opponent:o,evidence}:{opponent:OpponentProfile;evidence?:HandEvidence}){
 const bias=sizingBiasFor(o.profile,o.street),mean=meanSizing(o.sizing)
 return <details className="opponent-profile-snapshot">
  <summary>{o.name} · tendency profile</summary>
  <small><strong>Configured: {o.label}</strong> · sizing {bias<0?'smaller':bias>0?'larger':'neutral'}{bias!==0?' ('+(bias>0?'+':'')+bias.toFixed(2)+')':''}</small>
  {o.profile.targets&&<small>Targets: VPIP {Math.round(o.profile.targets.vpip)+'%'} · PFR {Math.round(o.profile.targets.pfr)+'%'} · flop c-bet {Math.round(o.profile.targets.flopCbet)+'%'}</small>}
  <small>Policy weights (not frequencies): aggression {pct(o.profile.aggression)} · fold {pct(o.profile.fold)}{o.profile.weights?' · fitted preflop/flop settings':o.profile.headsUpWeights?' · two-seat table defense preset':''}</small>
  <small><strong>Observed · retained hands (all policies)</strong></small>
  <small>VPIP {rate(o.hud?.VPIP)} · PFR {rate(o.hud?.PFR)} · flop c-bet {rate(o.hud?.['Flop c-bet'])}</small>
  <small>{o.street} sizing: {mean===null?'—':pct(mean)} of legal range · {o.sizing?.flexible??0} flexible, {o.sizing?.fixed??0} fixed, {o.sizing?.unknown??0} unknown</small>
  {o.profile.archetype&&<small>{archetypeNotes[o.profile.archetype].wins} {archetypeNotes[o.profile.archetype].weakness}</small>}
  <small><strong>Comparable decisions · {o.street}, {o.multiway?'multiway':'heads-up'}, same policy</strong></small>
  <small>Check when able to bet/raise: {rate(o.observed.check)}</small>
  <small>Facing a wager: fold {rate(o.observed.fold)} · call {rate(o.observed.call)} · raise {rate(o.observed.raise)}</small>
  <small>First eligible decision of each kind per completed hand. Small samples are not reliable; histories from other settings are excluded here.</small>
  {evidence&&<><small><strong>Modeled holdings · selected action</strong></small>
   <small>Fold with a straight/flush draw: {evidence.drawEffectiveSamples>=200?pct(evidence.drawFoldRate)+' · '+pct(evidence.drawFoldPath)+' of all paths':'insufficient samples'} ({Math.round(evidence.drawEffectiveSamples)} effective draw decisions)</small>
   <small>Currently weaker hands among calls: {evidence.callEffectiveSamples>=200?pct(evidence.worseAmongCalls)+' · '+pct(evidence.worseCallPath)+' of all paths':'insufficient samples'} ({Math.round(evidence.callEffectiveSamples)} effective calls)</small>
   <small>Sampled hidden holdings, not actual cards or guaranteed winning outs.</small></>}
 </details>
}
