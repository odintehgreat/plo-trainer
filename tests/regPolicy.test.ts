import test from 'node:test'
import assert from 'node:assert/strict'
import {botMoveForHand,botProfiles} from '../src/engine/bots.ts'
import {actionThresholds,holdingLikelihood,createStrengthEvaluator,type ActionContext} from '../src/engine/actionPolicy.ts'
import {postflopHolding} from '../src/engine/postflopHolding.ts'
import {regularThresholds,publicTablePressure} from '../src/engine/regPolicy.ts'
import {preflopHolding,preflopThresholds} from '../src/engine/preflopPolicy.ts'
import {buildPreflopDrill,preflopDrills} from '../src/engine/preflopDrills.ts'
import {lateOpenPressure,pressurePreference} from '../src/engine/tableAdvice.ts'
import type {ExplainableEstimate} from '../src/engine/decisionExplanation.ts'
import type {OpponentContext} from '../src/engine/opponentContext.ts'
import {nutValueBetSession} from './fixtures/nutValueBet.ts'
import type {CardCode} from '../src/engine/cards.ts'
const context:ActionContext={regPolicy:1,check:true,call:0,canAggress:true,aggressive:'bet',pot:30,strategy:{street:'Flop',position:1,opponents:1,spr:3},tablePressure:{funded:1,aggressive:0,sticky:0,tight:1}}
const board:CardCode[]=['9s','Ts','2d']
const draw=postflopHolding(['As','Qs','Jh','8h'],board)!,air=postflopHolding(['7h','5d','4c','3c'],board)!,made=postflopHolding(['9d','9h','Ac','Kh'],board)!
test('regular archetypes pressure with credible holdings, not random multiway air; stations defend playable hands more',()=>{
 const lag=botProfiles['Loose-aggressive'],station=botProfiles['Loose-passive'],tight=botProfiles['Tight-passive']
 assert.ok(regularThresholds(context,lag,draw).aggression>regularThresholds(context,lag,air).aggression*5)
 assert.ok(regularThresholds(context,lag,draw).aggression>regularThresholds(context,station,draw).aggression)
 const multi={...context,strategy:{...context.strategy!,opponents:4},tablePressure:{funded:4,aggressive:1,sticky:3,tight:0}}
 assert.ok(regularThresholds(multi,lag,air).aggression<regularThresholds(context,lag,air).aggression)
 assert.ok(regularThresholds(multi,lag,draw).aggression<regularThresholds(context,lag,draw).aggression)
 const facing={...context,check:false,call:10,aggressive:'raise' as const,eligiblePrice:.25}
 assert.ok(regularThresholds(facing,station,made).foldCut>regularThresholds(facing,tight,made).foldCut)
 assert.ok(regularThresholds(facing,station,air).foldCut<.10)
 assert.equal(regularThresholds({...facing,canAggress:false},lag,made).aggression,0)
 for(const profile of Object.values(botProfiles))for(const h of [draw,air,made]){
  const x=regularThresholds(facing,profile,h)
  assert.ok(x.aggression>=0&&x.aggression<=x.foldCut&&x.foldCut<=1)
 }
})
test('preflop speculative opens are discouraged by funded aggressive seats, while premium aces remain value raises',()=>{
 const {state}=buildPreflopDrill(preflopDrills[6])
 const c:ActionContext={...context,regPolicy:1,preflopPolicy:2,preflopPosition:1,preflopTier:'Unraised',preflopEffectiveBB:100,check:false,call:1,aggressive:'raise',strategy:{street:'Preflop',opponents:2,position:1,spr:20}}
 const profiles=botProfiles['Loose-aggressive'],cheap={...c,tablePressure:{funded:2,tight:2,sticky:0,aggressive:0}},pressure={...c,tablePressure:{funded:2,tight:0,sticky:1,aggressive:2}}
 const marginal=preflopHolding(['As','7s','4d','2c']),premium=preflopHolding(['As','Ah','Ks','Qh'])
 assert.ok(preflopThresholds(cheap,profiles,marginal).aggression>preflopThresholds(pressure,profiles,marginal).aggression)
 assert.deepEqual(preflopThresholds(cheap,profiles,premium),preflopThresholds(pressure,profiles,premium))
 assert.equal(publicTablePressure({...state,players:state.players.map(p=>p.id===2?{...p,remaining:0}:p)},1,()=>profiles).aggressive,0)
})
test('live regular observations are versioned, public and score with the exact shared likelihood partition',()=>{
 const {hand}=nutValueBetSession(),p=botProfiles['Loose-aggressive']
 const move=botMoveForHand(hand,'Loose-aggressive',()=>.25,p),obs=move.observation!
 assert.equal(obs.context.regPolicy,1)
 assert.equal('holding' in obs,false)
 const hole=hand.scenario.seats.find(s=>s.id===move.id)!.cards.filter(c=>c!==null)
 const actual=holdingLikelihood(obs,hole,createStrengthEvaluator())
 assert.ok(actual>0)
 const strength=createStrengthEvaluator()(hole,obs.board,true),h=postflopHolding(hole,obs.board)!
 const t=actionThresholds(obs.context,p,strength,undefined,undefined,h)
 assert.ok(t.aggression>=0&&t.aggression<=t.foldCut)
 const old={...obs.context,regPolicy:undefined,riverPolicy:undefined}
 assert.doesNotThrow(()=>actionThresholds(old,p,strength))
 const altered={...hand,scenario:{...hand.scenario,seats:hand.scenario.seats.map(s=>s.id===move.id?s:{...s,cards:['2h','3h','4h','5h'] as CardCode[]})}}
 assert.deepEqual(botMoveForHand(altered,'Loose-aggressive',()=>.25,p),move)
})
test('table-aware coaching only cautions supported multi-aggressor marginal opens and preserves clear value',()=>{
 const d=preflopDrills[2],{state}=buildPreflopDrill(d)
 const opening={...state,players:state.players.map(p=>({...p,actedAt:undefined,folded:false})),actorId:1}
 const hole:CardCode[]=['As','7s','4d','2c']
 const opponents=Object.fromEntries([2,3].map(id=>[id,{id,name:'Player '+id,profile:botProfiles['Loose-aggressive']}])) as OpponentContext
 const risk=opening.players.reduce((n,p)=>n+p.total,0)+2*(opening.currentBet-opening.players[0].street)
 const responses=[2,3].map(id=>({id,reached:.8,fold:.4,call:.25,check:0,raise:.35,effectiveSamples:300}))
 const row=(action:string,risk:number,ev:number,margin=1):ExplainableEstimate=>({action,risk,ev,margin,effectiveSamples:400,reraise:.45,allFold:.3,branchEV:{uncontested:0,contested:ev,aggression:0},futureDelta:0,responses})
 const rows=[row('call',opening.currentBet-opening.players[0].street,-.3),row('raise',risk,.2)]
 assert.ok(lateOpenPressure(opening,hole,rows,opponents))
 assert.equal(pressurePreference(opening,hole,rows,opponents)?.choice.action,'fold')
 assert.equal(pressurePreference(opening,['As','Ah','Ks','Qh'],rows,opponents),null)
 assert.equal(pressurePreference(opening,hole,[rows[0],row('raise',risk,10,.01)],opponents),null)
})
