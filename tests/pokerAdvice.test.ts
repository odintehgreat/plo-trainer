import test from 'node:test'
import assert from 'node:assert/strict'
import {pokerAdvice,pokerActionLabel} from '../src/engine/pokerAdvice.ts'
import {startBetting,playAction,type BettingState} from '../src/engine/betting.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {type ExplainableEstimate} from '../src/engine/decisionExplanation.ts'
import {cappedRiver} from './fixtures/cappedCall.ts'
import {premiumAcesHand} from './fixtures/premiumAces.ts'
import {nutValueBetSession} from './fixtures/nutValueBet.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import type {CardCode} from '../src/engine/cards.ts'
import {opponentContext} from '../src/engine/opponentContext.ts'

const flop=(closes=false):BettingState=>{
 const s=startBetting(presetScenario())
 return {...s,street:'Flop',actorId:1,currentBet:0,lastRaise:2,players:s.players.map(p=>({...p,total:15,street:0,remaining:p.starting-15,actedAt:closes&&p.id!==1?0:undefined}))}
}
const topSet:CardCode[]=['Ah','Ad','Kc','Qc'],wet:CardCode[]=['As','9h','4h']
const flushDraw:CardCode[]=['Ah','Kh','Jc','Td'],drawBoard:CardCode[]=['2h','9h','4d']
const row=(action:string,risk:number,ev:number,branchEV={uncontested:0,contested:ev,aggression:0}):ExplainableEstimate=>({action,risk,ev,margin:.25,effectiveSamples:500,branchEV,futureDelta:0,allFold:0,reraise:0,responses:[{id:2,fold:.1,call:.8,check:0,raise:.1,reached:1,effectiveSamples:500}]})

test('recommended standard sizing is named accurately, including raise-to and capped all-ins',()=>{
 const s=flop()
 assert.deepEqual(pokerActionLabel(s,{action:'bet',risk:20}),{title:'Bet ⅔ pot',streetTotal:20})
 assert.deepEqual(pokerActionLabel(s,{action:'bet',risk:30}),{title:'Bet pot',streetTotal:30})
 const pre=startBetting(presetScenario())
 assert.deepEqual(pokerActionLabel(pre,{action:'raise',risk:5}),{title:'Raise pot',streetTotal:6})
 const capped={...pre,players:pre.players.map(p=>p.id===pre.actorId?{...p,remaining:4}:p)}
 assert.deepEqual(pokerActionLabel(capped,{action:'raise',risk:4}),{title:'Raise all-in',streetTotal:5})
})

test('a top set value bet uses a concise contextual poker reason',()=>{
 const rows=[row('check',0,1),row('bet',20,4),row('bet',30,8)]
 const a=pokerAdvice(flop(),topSet,wet,rows,.75)!
 assert.equal(a.title,'Bet pot')
 assert.equal(a.confidence,'favored')
 assert.match(a.reason,/value.*top set/i)
 assert.match(a.reason,/call/i)
 assert.doesNotMatch(a.reason,/guarantee|EV|effective samples/)
})

test('a check behind closes betting; out-of-position draw advice only promises a possible free card',()=>{
 const rows=[row('check',0,5),row('bet',20,1)]
 rows[0].responses=[{id:2,fold:0,call:0,raise:.15,check:.85,reached:1,effectiveSamples:500}]
 const behind=pokerAdvice(flop(true),flushDraw,drawBoard,rows)!
 assert.equal(behind.title,'Check')
 assert.match(behind.reason,/behind.*flush draw.*turn for free/)
 const first=pokerAdvice(flop(),flushDraw,drawBoard,rows)!
 assert.match(first.reason,/expects this opponent to check often.*free card is possible/)
 rows[0].responses[0].effectiveSamples=30
 assert.match(pokerAdvice(flop(),flushDraw,drawBoard,rows)!.reason,/if everyone checks/)
})

test('wager pressure uses modeled folds and draw language without asserting that drawing hands fold',()=>{
 const bet=row('bet',20,4,{uncontested:6,contested:-1,aggression:-1})
 bet.allFold=.5
 const a=pokerAdvice(flop(),flushDraw,drawBoard,[row('check',0,1),bet])!
 assert.equal(a.title,'Bet ⅔ pot')
 assert.match(a.reason,/pressure.*without a showdown/)
 assert.match(a.reason,/flush draw.*improve if called/)
 assert.doesNotMatch(a.reason,/drawing hands (will |would )?fold/)
})

test('virtual fold and capped call use the actual model choice, not unconditional equity advice',()=>{
 const h=cappedRiver(),hole=h.scenario.seats[0].cards.filter(c=>c!==null),board=h.scenario.board.filter(c=>c!==null)
 const call=pokerAdvice(h.betting,hole,board,[row('call',5,40)])!
 assert.equal(call.title,'Call')
 assert.match(call.reason,/nuts.*all-in/)
 assert.equal(pokerAdvice(h.betting,['7s','2h','4d','5h'],board,[row('call',5,-4)])?.title,'Fold')
})

test('uncertain comparisons remain tentative; unsupported or stale selections are withheld',()=>{
 const a=row('check',0,1),b=row('bet',20,1.2)
 assert.equal(pokerAdvice(flop(),flushDraw,drawBoard,[a,b])?.confidence,'tentative')
 assert.equal(pokerAdvice(flop(),flushDraw,drawBoard,[a,{...b,effectiveSamples:100}])?.lowSamples,true)
 assert.equal(pokerAdvice(flop(),flushDraw,drawBoard,[a,{...b,effectiveSamples:19}]),null)
 assert.equal(pokerAdvice(flop(),flushDraw,drawBoard,[a,{...b,risk:99}]),null)
 assert.equal(pokerAdvice(flop(),flushDraw,drawBoard,[a,{...b,ev:NaN}]),null)
})

test('response model evaluates legal standard poker sizes and a custom wager, with paired comparisons',()=>{
 const scenario=presetScenario()
 scenario.seats[0].cards=topSet
 scenario.board=[...wet,null,null]
 const hand={scenario,betting:flop()},view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,evidence,'Balanced',{},8,42,17,false)
 assert.deepEqual(rows.filter(r=>r.action==='bet').map(r=>r.risk),[2,10,15,17,20,30])
 assert.ok(rows.every(r=>r.paired.length===rows.length-1))
})

test('a dangerous board does not turn top set into the nuts or invent an opponent holding',()=>{
 const board:CardCode[]=['As','Ks','Qs']
 const a=pokerAdvice(flop(),topSet,board,[row('check',0,1),row('bet',20,4)],.3)!
 assert.equal(a.title,'Bet ⅔ pot')
 assert.match(a.reason,/top set/)
 assert.doesNotMatch(a.reason,/the nuts|opponent has|will fold/)
})

test('villain-specific draw and value explanations require sufficient subset evidence and material reach',()=>{
 const state=flop(),opponents=opponentContext(state,presetScenario(),'Passive',{})
 opponents[2].name='Villain'
 opponents[2].observed.call={hits:19,opportunities:20}
 const bet=row('bet',20,6)
 bet.responses[0].handEvidence={drawEffectiveSamples:0,drawFoldRate:0,drawFoldPath:0,callEffectiveSamples:300,worseAmongCalls:.8,worseCallPath:.6}
 assert.match(pokerAdvice(state,topSet,wet,[row('check',0,1),bet],.75,opponents)!.reason,/Villain often calls.*currently weaker hands/)
 bet.responses[0].handEvidence.callEffectiveSamples=30
 assert.doesNotMatch(pokerAdvice(state,topSet,wet,[row('check',0,1),bet],.75,opponents)!.reason,/currently weaker/)
 bet.responses[0].handEvidence.callEffectiveSamples=300
 bet.responses[0].handEvidence.worseCallPath=.01
 assert.doesNotMatch(pokerAdvice(state,topSet,wet,[row('check',0,1),bet],.75,opponents)!.reason,/currently weaker/)
 bet.allFold=.6;bet.branchEV={uncontested:8,contested:-1,aggression:-1}
 bet.responses[0].handEvidence={drawEffectiveSamples:300,drawFoldRate:.8,drawFoldPath:.25,callEffectiveSamples:0,worseAmongCalls:0,worseCallPath:0}
 assert.match(pokerAdvice(state,flushDraw,drawBoard,[row('check',0,1),bet],.3,opponents)!.reason,/Villain folding straight or flush draws/)
 bet.responses[0].handEvidence.drawEffectiveSamples=199
 assert.doesNotMatch(pokerAdvice(state,flushDraw,drawBoard,[row('check',0,1),bet],.3,opponents)!.reason,/folding straight or flush draws/)
})

test('prior passive behavior only corroborates a supported check; wider-field aggression prevents a free-card prediction',()=>{
 const state=flop(),opponents=opponentContext(state,presetScenario(),'Passive',{})
 opponents[2].name='Villain';opponents[2].observed.check={hits:25,opportunities:25}
 const check=row('check',0,6),bet=row('bet',20,1)
 check.responses=[{id:2,fold:0,call:0,check:.9,raise:.1,reached:1,effectiveSamples:500}]
 assert.match(pokerAdvice(state,flushDraw,drawBoard,[check,bet],.3,opponents)!.reason,/Villain has checked often.*model expects another check/)
 check.responses.push({id:3,fold:0,call:0,check:.2,raise:.8,reached:.9,effectiveSamples:450})
 check.reraise=.82
 assert.doesNotMatch(pokerAdvice(state,flushDraw,drawBoard,[check,bet],.3,opponents)!.reason,/Villain has checked often/)
 check.responses[0].effectiveSamples=30;check.reraise=.1
 assert.doesNotMatch(pokerAdvice(state,flushDraw,drawBoard,[check,bet],.3,opponents)!.reason,/Villain has checked often/)
})

test('river nuts betting is a value play even when many opponents fold in the model',()=>{
 const {hand}=nutValueBetSession()
 const hole=hand.scenario.seats[0].cards.filter(c=>c!==null),board=hand.scenario.board.filter(c=>c!==null)
 const check=row('check',0,30),bet=row('bet',30,38,{uncontested:24,contested:14,aggression:0})
 bet.allFold=.8
 bet.responses[0].fold=.8;bet.responses[0].call=.2
 const result=pokerAdvice(hand.betting,hole,board,[check,bet],1)!
 assert.match(result.reason,/value.*nuts/i)
 assert.doesNotMatch(result.reason,/pressure/)
})

test('preflop coaching links connected and suited cards to building the pot, using real postflop position',()=>{
 const h=startBetting(presetScenario()),rows=[row('call',1,1),row('raise',5,4)]
 const rundown:CardCode[]=['Js','Ts','9h','8h']
 const advice=pokerAdvice(h,rundown,[],rows)!
 assert.equal(advice.title,'Raise pot')
 assert.match(advice.reason,/build the pot.*straights and flushes/)
 assert.match(advice.reason,/button heads-up.*act last/)
 const strongPair:CardCode[]=['Ks','Kh','Qs','Jh']
 const a=pokerAdvice(h,strongPair,[],rows)!
 assert.match(a.reason,/value.*high pair.*big set.*straights and flushes/)
 assert.match(a.reason,/button heads-up/)
 const outOfPosition={...h,dealerId:2}
 assert.doesNotMatch(pokerAdvice(outOfPosition,strongPair,[],rows)!.reason,/button|in position|act last/)
})

test('preflop calls with low pairs explain set potential and pot control, not a value raise',()=>{
 const state=startBetting(presetScenario()),pairs:CardCode[]=['8s','8h','3c','3d']
 const advice=pokerAdvice(state,pairs,[],[row('call',1,4),row('raise',5,1)])!
 assert.equal(advice.title,'Call')
 assert.match(advice.reason,/keep the pot small.*two low pairs/)
 assert.match(advice.reason,/flop a strong set/)
 const r=pokerAdvice(state,pairs,[],[row('call',1,1),row('raise',5,4)])!
 assert.equal(r.choice.action,'raise','Explanation does not override the model')
 assert.match(r.reason,/pressure.*two low pairs.*bigger sets/i)
 assert.doesNotMatch(r.reason,/raise for value|premium/i)
 const f=pokerAdvice(state,pairs,[],[row('call',1,-1),row('raise',5,-4)])!
 assert.equal(f.title,'Fold')
 assert.match(f.reason,/bigger sets.*Fold/)
})

test('preflop checks, folds and capped calls do not claim future bets or impossible straight and flush potential',()=>{
 const state=startBetting(presetScenario())
 const weak:CardCode[]=['As','7h','3c','Td']
 const fold=pokerAdvice(state,weak,[],[row('call',1,-2),row('raise',5,-1)])!
 assert.equal(fold.title,'Fold')
 assert.match(fold.reason,/do not work together.*Fold/)
 const trips:CardCode[]=['As','Ah','Ad','3c']
 assert.match(pokerAdvice(state,trips,[],[row('call',1,-2),row('raise',5,-1)])!.reason,/exactly two hole cards/)
 const bb=playAction(state,1,'call')
 const check=pokerAdvice(bb,['8s','8h','3c','3d'],[],[row('check',0,4),row('raise',4,1)])!
 assert.equal(check.title,'Check')
 assert.match(check.reason,/two low pairs.*flop for free/)
 const cap=premiumAcesHand('capped').betting
 const capped=pokerAdvice(cap,['8s','8h','3c','3d'],[],[row('call',2,3)])!
 assert.equal(capped.title,'Call')
 assert.match(capped.reason,/no further betting/)
 assert.doesNotMatch(capped.reason,/put more money in|keep the pot small/)
 const singleSuit:CardCode[]=['As','3s','9h','Kd']
 const a=pokerAdvice(state,singleSuit,[],[row('call',1,1),row('raise',5,4)])!
 assert.match(a.reason,/nut flushes/)
 assert.doesNotMatch(a.reason,/straights|two suits/)
})

test('all preflop advice examples are at most two plain-English sentences',()=>{
 const state=startBetting(presetScenario())
 for(const hole of [['As','Ah','Js','Th'],['Ks','Kh','Qs','Jh'],['Js','Ts','9h','8h'],['8s','8h','3c','3d'],['As','7h','3c','Td'],['As','Ah','Ad','3c']] as CardCode[][]){
  for(const [c,r] of [[4,1],[1,4],[-1,-4]]){
   const advice=pokerAdvice(state,hole,[],[row('call',1,c),row('raise',5,r)])!
   assert.ok(advice.reason.split(/[.!?](?: |$)/).filter(Boolean).length<=2,advice.reason)
   assert.ok(advice.reason.split(/\s+/).length<=40,advice.reason)
   assert.doesNotMatch(advice.reason,/\bEV\b|ESS|posterior|effective samples|guarantee/)
  }
 }
})
