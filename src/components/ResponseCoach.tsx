import {useState} from 'react'
import {responseEV} from '../engine/responseEV'
import {publicEquityScenario,publicActionInference} from '../engine/coaching'
import {seatName} from '../engine/scenario'
import type {ManualHand} from '../engine/manualHand'
import type {BotStyle,BotOverrides,BotMove} from '../engine/bots'
export function ResponseCoach({hand,style,overrides,history,infer}:{hand:ManualHand;style:BotStyle;overrides:BotOverrides;history:BotMove[];infer:boolean}){
 const [result,setResult]=useState<ReturnType<typeof responseEV>>([])
 const [error,setError]=useState('')
 function calculate(){
  try{
   const view=publicEquityScenario(hand,hand.scenario.heroId),evidence=publicActionInference(hand,view,history)
   setResult(responseEV(view,hand.betting,infer?evidence:{live:evidence.live.map(()=>[]),folded:evidence.folded.map(()=>[])},style,overrides));setError('')
  }catch(e){setError(String(e));setResult([])}
 }
 return <section><h4>Opponent-specific response estimates</h4><button type="button" onClick={calculate}>Simulate candidate sizes</button>
 {error&&<p role="alert">{error}</p>}
 {result.map(row=><details key={row.risk}><summary>{row.risk} chips · modeled EV {row.ev.toFixed(2)} · all fold {(row.allFold*100).toFixed(1)}% · reraise {(row.reraise*100).toFixed(1)}%</summary><p>Effective samples: {Math.round(row.effectiveSamples)} / 600 {row.effectiveSamples<200?'— noisy estimate':''}</p>{row.responses.map(r=><p key={r.id}>{seatName(hand.scenario,r.id)}: {r.reached?('fold '+(r.fold*100).toFixed(1)+'% · call '+(r.call*100).toFixed(1)+'% · raise '+(r.raise*100).toFixed(1)+'%'):'not reached'} (reached {(r.reached*100).toFixed(1)}%)</p>)}</details>)}
 <p>Samples joint hidden hands, uses public action likelihoods when enabled, and simulates responses in order. Hero folds to any reraise; otherwise remaining hands run directly to showdown with side-pot settlement. No later betting or optimal-strategy claim. Response percentages are conditional on reaching that seat.</p></section>
}
