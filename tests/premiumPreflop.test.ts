import test from 'node:test'
import assert from 'node:assert/strict'
import {actionThresholds,holdingLikelihood,createStrengthEvaluator,type ActionObservation,type ActionContext} from '../src/engine/actionPolicy.ts'
import {isDoubleSuitedAces,preflopPosition,premiumAcesContinuation,PREFLOP_POLICY_VERSION} from '../src/engine/preflopPolicy.ts'
import {premiumPreflopPreference} from '../src/engine/premiumPreflopAdvice.ts'
import {actorLegal,botMoveForHand,botProfiles,botStyles} from '../src/engine/bots.ts'
import {pokerAdvice} from '../src/engine/pokerAdvice.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {premiumAcesHand,premiumAces} from './fixtures/premiumAces.ts'
import type {ExplainableEstimate} from '../src/engine/decisionExplanation.ts'

const strength=createStrengthEvaluator()
const row=(action:string,risk:number,ev:number,ess=500,margin=.5):ExplainableEstimate=>({action,risk,ev,margin,effectiveSamples:ess,branchEV:{uncontested:0,contested:ev,aggression:0},futureDelta:0,allFold:0,reraise:0,responses:[]})
const sameAction=(a:{action:string;risk:number},b:{action:string;risk:number})=>a.action===b.action&&a.risk===b.risk

test('double-suited aces are precisely two aces with two ace-suited side cards',()=>{
 assert.equal(isDoubleSuitedAces(premiumAces),true)
 assert.equal(isDoubleSuitedAces(['As','Ah','Js','Ts']),false)
 assert.equal(isDoubleSuitedAces(['As','Ah','Ad','Ts']),false)
 assert.equal(isDoubleSuitedAces(['Ks','Kh','Js','Th']),false)
 assert.equal(isDoubleSuitedAces(['As','Ah','Ks','Kh']),true)
})

test('all seven normal bot styles raise double-suited aces almost always on the heads-up button',()=>{
 const hand=premiumAcesHand(),state=hand.betting
 assert.equal(preflopPosition(state,1),1)
 assert.equal(preflopPosition(state,2),0)
 for(const style of botStyles){
  const move=botMoveForHand(hand,style,()=>.9)
  assert.equal(move.action,'raise',style)
  assert.equal(move.observation?.context.preflopPolicy,PREFLOP_POLICY_VERSION)
  const o={...move.observation!,action:'raise' as const,context:{...move.observation!.context,sizing:undefined}}
  assert.ok(holdingLikelihood(o,premiumAces,strength)>=.98,style)
  assert.equal(holdingLikelihood({...o,action:'fold'},premiumAces,strength),0)
  assert.equal('premiumAces' in o.context,false)
  assert.equal('hole' in o,false)
  assert.ok(move.amount>=actorLegal(state)!.min!&&move.amount<=actorLegal(state)!.max!)
 }
 const passive=botMoveForHand(hand,'Passive',()=>.1,{aggression:0,fold:1})
 assert.equal(passive.action,'call','Explicit zero aggression stays zero')
})

test('versioned likelihood distinguishes premium aces and preserves both legacy preflop policies',()=>{
 const h=premiumAcesHand(),o=botMoveForHand(h,'Balanced',()=>.1).observation!
 const ctx={...o.context,sizing:undefined},newObs={...o,context:ctx,action:'raise' as const},old={...newObs,context:{...ctx,preflopPolicy:undefined}}
 assert.ok(holdingLikelihood(old,premiumAces,strength)<.5)
 assert.ok(holdingLikelihood(newObs,premiumAces,strength)>.98)
 const other=['Ks','Kh','Js','Th'] as const
 const v1={...newObs,context:{...ctx,preflopPolicy:1}}
 assert.equal(holdingLikelihood(v1,[...other],strength),holdingLikelihood(old,[...other],strength))
 assert.ok(holdingLikelihood(newObs,[...other],strength)>holdingLikelihood(v1,[...other],strength))
 assert.ok(holdingLikelihood(v1,premiumAces,strength)>.98)
 assert.throws(()=>actionThresholds(ctx,o.profile,.9),/holding assessment/)
 const check:ActionContext={...ctx,check:true,call:0,canAggress:false}
 const locked={...newObs,context:check}
 assert.equal(holdingLikelihood({...locked,action:'check'},premiumAces,strength),1)
})

test('premium coach prefers a legal pot raise even if the approximate estimate favors calling or is undersampled',()=>{
 const hand=premiumAcesHand(),state=hand.betting
 // Clear disagreement, not a fabricated EV advantage.
 const estimates=[row('call',1,12),row('raise',3,5),row('raise',4,5),row('raise',5,5)]
 const advice=pokerAdvice(state,premiumAces,[],estimates)!
 assert.equal(advice.title,'Raise pot')
 assert.equal(advice.confidence,'strategy')
 assert.match(advice.reason,/double-suited aces.*button heads-up/i)
 assert.match(advice.modelNote!,/model distinctly prefers call/)
 assert.equal(premiumPreflopPreference(state,premiumAces,estimates)?.modelClearlyAgrees,false)
 const noisy=estimates.map(r=>({...r,effectiveSamples:5}))
 const low=pokerAdvice(state,premiumAces,[],noisy)!
 assert.equal(low.title,'Raise pot')
 assert.equal(low.confidence,'strategy')
 assert.match(low.modelNote!,/sample is too small/)
 const bestSize=[row('call',1,2),row('raise',3,9),row('raise',4,5),row('raise',5,7)]
 assert.equal(pokerAdvice(state,premiumAces,[],bestSize)?.choice.risk,3,'Clear sizing evidence wins over pot default')
 const notAces=['Ks','Kh','Js','Th'] as const
 assert.equal(pokerAdvice(state,[...notAces],[],estimates)?.choice.action,'call')
 assert.equal(pokerAdvice(state,premiumAces,[],[row('call',1,1),row('raise',99,10)]),null)
})

test('coach raises premium aces on button, from big blind versus open, versus three-bet and in multiway limped pot; never illegal raise',()=>{
 for(const kind of ['button','bb','threeBet','multiway'] as const){
  const hand=premiumAcesHand(kind),l=actorLegal(hand.betting)!
  const rows=[row('call',l.call,12),row('raise',l.min!,7),row('raise',l.max!,7)]
  const advice=pokerAdvice(hand.betting,premiumAces,[],rows)!
  assert.equal(advice.choice.action,'raise',kind)
  assert.equal(advice.choice.risk,l.max)
  assert.match(advice.reason,/value.*double-suited aces/)
 }
 const h=premiumAcesHand('capped'),l=actorLegal(h.betting)!
 assert.equal(l.max,null)
 assert.deepEqual(premiumAcesContinuation(l),{action:'call',amount:l.call})
 const advice=pokerAdvice(h.betting,premiumAces,[],[row('call',l.call,3)])!
 assert.equal(advice.title,'Call')
 assert.match(advice.reason,/no legal raise/)
})

test('paired response EV no longer forfeits all premium preflop reraises; each archetype models a raise-first HU strategy',()=>{
 const hand=premiumAcesHand(),view=publicEquityScenario(hand,1),e=publicActionInference(hand,view,[])
 for(const style of botStyles){
  const rows=responseEV(view,hand.betting,e,style,{},400,42,undefined,false)
  assert.ok(rows.some(r=>r.reraise>0),style)
  assert.ok(rows.every(r=>r.branchEV.aggression===0),style)
  const passive=rows.find(r=>r.action==='call')!
  const max=rows.filter(r=>r.action==='raise').at(-1)!
  assert.ok(max.ev>passive.ev,style)
  const advice=pokerAdvice(hand.betting,premiumAces,[],rows)!
  assert.equal(advice.choice.action,'raise',style)
  for(const r of rows){
   assert.ok(Math.abs(r.ev-r.branchEV.uncontested-r.branchEV.contested-r.branchEV.aggression-r.futureDelta)<1e-8)
   for(const x of r.responses)if(x.reached)assert.ok(Math.abs(x.fold+x.call+x.check+x.raise-1)<1e-8)
   for(const x of r.paired){const q=rows.find(k=>sameAction(k,x));assert.ok(Math.abs(x.gap-(r.ev-(q?.ev??0)))<1e-8)}
  }
 }
})

test('premium preflop EV continuation remains deterministic, private-card-safe and legal with a capped call',()=>{
 const hand=premiumAcesHand('threeBet'),view=publicEquityScenario(hand,1),e=publicActionInference(hand,view,[])
 const run=()=>responseEV(view,hand.betting,e,'Aggressive',{},64,42,undefined,false)
 const rows=run()
 assert.deepEqual(rows,run())
 assert.ok(rows.every(r=>r.branchEV.aggression===0))
 assert.equal(pokerAdvice(hand.betting,premiumAces,[],rows)?.choice.action,'raise')
 const capped=premiumAcesHand('capped'),v=publicEquityScenario(capped,2),ev=responseEV(v,capped.betting,publicActionInference(capped,v,[]),'Aggressive',{},64,42,undefined,false)
 assert.deepEqual(ev.map(r=>r.action),['call'])
 assert.equal(pokerAdvice(capped.betting,premiumAces,[],ev)?.choice.action,'call')
})

test('future-street simulation retains premium AA raise-first coaching; sizing sensitivity works without future streets',async()=>{
 const hand=premiumAcesHand(),view=publicEquityScenario(hand,1),e=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,e,'Loose-aggressive',{},32,42,undefined,true)
 assert.equal(pokerAdvice(hand.betting,premiumAces,[],rows)?.choice.action,'raise')
 for(const r of rows)assert.ok(Math.abs(r.ev-r.branchEV.uncontested-r.branchEV.contested-r.branchEV.aggression-r.futureDelta)<1e-8)
 const {sensitivity}=await import('../src/engine/sensitivity.ts')
 const sweep=sensitivity([view,hand.betting,e,'Aggressive',{},64,42,undefined,false],2,'sizing')
 assert.equal(sweep.axis,'sizing')
 assert.equal(sweep.future,false)
 assert.ok(sweep.scenarios[0].options.some((r,i)=>r.ev!==sweep.scenarios[2].options[i].ev))
})
