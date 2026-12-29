import test from 'node:test'
import assert from 'node:assert/strict'
import {preflopHolding,preflopThresholds,premiumPreflopContext,preflopContinuation,preflopRaiseTier,PREFLOP_POLICY_VERSION} from '../src/engine/preflopPolicy.ts'
import {actorLegal,botMoveForHand,botProfiles,botStyles} from '../src/engine/bots.ts'
import {actionLikelihood,createStrengthEvaluator,holdingLikelihood,sizingProbability,sizingBiasFor,type ActionContext} from '../src/engine/actionPolicy.ts'
import {fitProfile,simulateProfileReport,simulateProfile} from '../src/engine/calibration.ts'
import {addSeat,presetScenario,deck} from '../src/engine/scenario.ts'
import {playAction,streets} from '../src/engine/betting.ts'
import {premiumAcesHand} from './fixtures/premiumAces.ts'
import type {CardCode} from '../src/engine/cards.ts'
import {pokerAdvice} from '../src/engine/pokerAdvice.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {opponentContext} from '../src/engine/opponentContext.ts'
import type {ExplainableEstimate} from '../src/engine/decisionExplanation.ts'

const holdings:Record<string,CardCode[]>={premium:['As','Ah','Js','Th'],high:['Ks','Kh','Qs','Jh'],rundown:['Js','Ts','9h','8h'],low:['8s','8h','3c','3d'],playable:['Ks','Kh','7c','2d'],speculative:['9s','9h','5c','2d'],weak:['As','7h','3c','Td'],trips:['As','Ah','Ad','3c']}
const row=(action:string,risk:number,ev:number):ExplainableEstimate=>({action,risk,ev,margin:.25,effectiveSamples:500,branchEV:{uncontested:0,contested:ev,aggression:0},futureDelta:0,allFold:0,reraise:0,responses:[]})
const obs=(call:number,fold:number,raise:number,id=2,isolated=0)=>({id,call,fold,raise,check:0,reached:1,effectiveSamples:500,isolated})
const context=(overrides:Partial<ActionContext>={}):ActionContext=>({preflopPolicy:PREFLOP_POLICY_VERSION,preflopPosition:1,preflopTier:'Unraised',preflopEffectiveBB:100,check:false,call:1,canAggress:true,aggressive:'raise',pot:3,strategy:{street:'Preflop',opponents:1,position:0,spr:50},...overrides})

test('preflop class policy distinguishes coordinated high pairs/rundowns, low pairs, speculative and weak hands',()=>{
 assert.deepEqual(Object.values(holdings).map(h=>preflopHolding(h).tier),['Premium AA','Strong','Strong','Low pairs','Playable','Speculative','Weak','Weak'])
 const c=context(),p=botProfiles.Balanced,threshold=(h:CardCode[])=>preflopThresholds(c,p,preflopHolding(h))
 assert.ok(threshold(holdings.high).aggression>.6)
 assert.ok(threshold(holdings.low).foldCut>threshold(holdings.low).aggression*4)
 assert.ok(threshold(holdings.weak).foldCut<.40)
 for(const h of Object.values(holdings))for(const style of botStyles)for(const c of [context(),context({preflopTier:'Reraised',call:18,pot:24}),context({check:true,call:0}),context({canAggress:false})]){
  const profile=botProfiles[style],holding=preflopHolding(h)
  const sum=(['raise','fold','call','check'] as const).reduce((n,action)=>n+actionLikelihood({action,context:c,profile,board:[]},.5,undefined,holding),0)
  assert.ok(Math.abs(sum-1)<1e-9)
 }
})
test('real betting state tracks raise tiers, legacy unknowns, true position, crowd, price and stack effects',()=>{
 const initial=premiumAcesHand().betting
 assert.equal(preflopRaiseTier(initial),'Unraised')
 const opened=playAction(initial,1,'raise',5),reraised=playAction(opened,2,'raise',16)
 assert.equal(preflopRaiseTier(opened),'Raised')
 assert.equal(preflopRaiseTier(reraised),'Reraised')
 assert.equal(preflopRaiseTier({...reraised,preflopRaises:undefined}),'Unknown raised')
 assert.equal(premiumPreflopContext(initial,1).preflopPosition,1)
 assert.equal(premiumPreflopContext(initial,2).preflopPosition,0)
 const c=context(),p=botProfiles.Balanced,h=preflopHolding(holdings.high)
 assert.ok(preflopThresholds(c,p,h).aggression>preflopThresholds({...c,preflopPosition:0},p,h).aggression)
 const tougher=context({preflopTier:'Reraised',call:16,pot:20,strategy:{street:'Preflop',opponents:4,position:0,spr:8}})
 assert.ok(preflopThresholds(tougher,p,h).foldCut<preflopThresholds(c,p,h).foldCut)
 const defense=context({preflopTier:'Raised',preflopPosition:0,call:2,pot:6})
 assert.ok(preflopThresholds(defense,p,preflopHolding(holdings.speculative)).foldCut>.40)
 assert.ok(preflopThresholds({...defense,strategy:{...defense.strategy!,opponents:4}},p,preflopHolding(holdings.speculative)).foldCut<preflopThresholds(defense,p,preflopHolding(holdings.speculative)).foldCut)
 const low=preflopHolding(holdings.low)
 assert.ok(preflopThresholds({...c,preflopEffectiveBB:20},p,low).foldCut<preflopThresholds(c,p,low).foldCut)
 assert.equal(preflopContinuation(reraised,actorLegal(reraised)!,h).action,'call')
 assert.equal(preflopContinuation(reraised,actorLegal(reraised)!,low).action,'fold')
})
test('street sizing targets persist into the sampler and likelihood without reinterpreting older profile observations',()=>{
 const p={...botProfiles.Balanced,sizingBias:0,streetSizingBias:{Preflop:1,River:-1}}
 assert.equal(sizingBiasFor(p,'Flop'),0)
 assert.ok(sizingProbability(1,20,20,.6,p,'Preflop')>sizingProbability(1,20,20,.6,p,'River'))
 for(const s of streets)assert.ok(Math.abs(Array.from({length:20},(_,i)=>sizingProbability(1,20,i+1,.6,p,s)).reduce((a,b)=>a+b,0)-1)<1e-9)
 const hand=premiumAcesHand(),m=botMoveForHand(hand,'Balanced',()=>.1,p),o=m.observation!
 assert.equal(o.context.preflopPolicy,PREFLOP_POLICY_VERSION)
 assert.equal('tier' in o.context,false)
 assert.equal('hole' in o,false)
 assert.ok(holdingLikelihood(o,holdings.premium,createStrengthEvaluator())>0)
 const legacy={...o,context:{...o.context,preflopPolicy:1}}
 assert.ok(holdingLikelihood(legacy,holdings.premium,createStrengthEvaluator())>0)
})
test('seeded holdouts report class/raise-tier/position and street sizing with normalized counts; target fitting is reproducible',()=>{
 let config=presetScenario();while(config.seats.length<6)config=addSeat(config)
 const profile={...botProfiles.Balanced,sizingTargets:{Preflop:70,River:50}}
 const report=simulateProfileReport(config,2,profile,'Balanced',70,100)
 assert.deepEqual(report,simulateProfileReport(config,2,profile,'Balanced',70,100))
 assert.ok(Object.keys(report.preflop).some(k=>k.includes('Unraised')&&k.includes('BB')))
 for(const r of [...Object.values(report.preflop),...Object.values(report.river)]){
  assert.equal(r.opportunities,r.call+r.fold+r.check+r.raise)
  assert.ok(r.open<=r.openOpportunity&&r.limp<=r.limpOpportunity&&r.threeBet<=r.threeBetOpportunity&&r.continued<=r.continueOpportunity)
 }
 for(const r of Object.values(report.sizing)){assert.equal(r.flexible,r.small+r.middle+r.large);if(r.mean!==null){assert.ok(r.mean>=0&&r.mean<=1);if(r.interval)assert.ok(r.interval[0]<=r.mean&&r.mean<=r.interval[1])}}
 assert.deepEqual(simulateProfile(config,2,profile,'Balanced',70,100),report.hud)
 const fit=fitProfile(presetScenario(),2,profile,'Balanced',12,42)
 assert.equal(fit.training.hands,12);assert.equal(fit.holdoutReport.hands,24)
 assert.notEqual(fit.training.seed,fit.holdoutReport.seed)
 assert.deepEqual(fit.holdout,fit.holdoutReport.hud)
 assert.ok(fit.scenario.seats.every(s=>s.cards.every(c=>c===null)))
 assert.deepEqual(fit,fitProfile(presetScenario(),2,profile,'Balanced',12,42))
})
test('coach names only well-supported villains for blind steals, value, isolation and reraise avoidance',()=>{
 const hand=premiumAcesHand(),state=hand.betting,opponents=opponentContext(state,hand.scenario,'Balanced',{})
 opponents[2].name='Villain'
 const call=row('call',1,1),raise=row('raise',5,5)
 raise.responses=[obs(.15,.80,.05)];raise.allFold=.80
 assert.match(pokerAdvice(state,holdings.speculative,[],[call,raise],undefined,opponents)!.reason,/steal the blinds.*Villain to fold/)
 raise.responses[0].effectiveSamples=30
 assert.doesNotMatch(pokerAdvice(state,holdings.speculative,[],[call,raise],undefined,opponents)!.reason,/Villain/)
 raise.responses=[obs(.8,.15,.05)];raise.allFold=.15
 assert.match(pokerAdvice(state,holdings.high,[],[call,raise],undefined,opponents)!.reason,/value.*Villain to call/)
 opponents[2].preflopFacing={Raised:{call:{hits:22,opportunities:25},fold:{hits:0,opportunities:25},raise:{hits:3,opportunities:25},check:{hits:0,opportunities:0}}}
 assert.match(pokerAdvice(state,holdings.high,[],[call,raise],undefined,opponents)!.reason,/Villain has often called.*model expects/)
 call.ev=5;raise.ev=1;raise.responses=[obs(.2,.15,.65)]
 assert.match(pokerAdvice(state,holdings.low,[],[call,raise],undefined,opponents)!.reason,/keep the pot small.*Villain to reraise/)
 const multi=premiumAcesHand('multiway'),l=actorLegal(multi.betting)!,os=opponentContext(multi.betting,multi.scenario,'Balanced',{})
 os[2].name='Loose caller'
 const value=row('raise',l.max!,8);value.responses=[obs(.75,.2,.05,2,.5)]
 const iso=pokerAdvice(multi.betting,holdings.high,[],[row('call',l.call,1),value],undefined,os)!
 assert.match(iso.reason,/Loose caller calling while the rest fold/)
 value.responses[0].isolated=.1
 assert.doesNotMatch(pokerAdvice(multi.betting,holdings.high,[],[row('call',l.call,1),value],undefined,os)!.reason,/rest fold/)
})

test('uncertain preflop choices use an explicit class strategy tie-break, not a fabricated EV lead',()=>{
 const state=premiumAcesHand().betting
 const c=row('call',1,3),r=row('raise',5,2.8)
 const strong=pokerAdvice(state,holdings.high,[],[c,r])!
 assert.equal(strong.title,'Raise pot')
 assert.equal(strong.confidence,'strategy')
 assert.match(strong.modelNote!,/starting-hand strategy/)
 c.ev=2.8;r.ev=3
 const pair=pokerAdvice(state,holdings.low,[],[c,r])!
 assert.equal(pair.title,'Call');assert.equal(pair.confidence,'strategy')
 r.ev=10
 assert.equal(pokerAdvice(state,holdings.low,[],[c,r])!.title,'Raise pot')
})

test('seeded heads-up public response model recommends strong value raises and low-pair pot control across three styles',()=>{
 for(const style of ['Tight-passive','Balanced','Loose-aggressive'] as const){
  for(const [key,action] of [['premium','raise'],['high','raise'],['rundown','raise'],['low','call']] as const){
   const hand=premiumAcesHand()
   hand.scenario.seats[0].cards=holdings[key]
   hand.scenario.seats[1].cards=deck.filter(c=>!holdings[key].includes(c)).slice(0,4)
   const view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
   const rows=responseEV(view,hand.betting,evidence,style,{},600,42,undefined,false)
   const advice=pokerAdvice(hand.betting,holdings[key],[],rows,undefined,opponentContext(hand.betting,hand.scenario,style,{}))!
   assert.equal(advice.choice.action,action,style+' '+key)
   assert.ok(rows.every(r=>Math.abs(r.ev-r.branchEV.uncontested-r.branchEV.contested-r.branchEV.aggression-r.futureDelta)<1e-8))
   for(const r of rows)for(const x of r.responses)assert.ok((x.isolated??0)<=x.reached*x.call+1e-8)
  }
 }
})
