import test from 'node:test'
import assert from 'node:assert/strict'
import {actionLikelihood,actionThresholds,createStrengthEvaluator,holdingLikelihood,type ActionContext,type ActionObservation} from '../src/engine/actionPolicy.ts'
import {riverHolding,riverCallPrice,RIVER_POLICY_VERSION} from '../src/engine/riverPolicy.ts'
import {botMoveForHand,botProfiles,botStyles} from '../src/engine/bots.ts'
import {playAction} from '../src/engine/betting.ts'
import {deck} from '../src/engine/scenario.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {nutValueBetSession} from './fixtures/nutValueBet.ts'
import {cappedRiver} from './fixtures/cappedCall.ts'
import type {CardCode} from '../src/engine/cards.ts'

const dry:CardCode[]=['Ks','9h','7d','4c','2s']
const air:CardCode[]=['Ah','Qc','Jd','3h']
const set:CardCode[]=['Kh','Kd','Jd','3h']
const pair:CardCode[]=['Kh','Qc','Jd','3h']
const context:ActionContext={riverPolicy:RIVER_POLICY_VERSION,check:false,call:100,pot:200,canAggress:true,aggressive:'raise',strategy:{street:'River',position:.5,opponents:1,spr:4}}
const strength=createStrengthEvaluator()
const prob=(hole:CardCode[],board:CardCode[],ctx=context,profile=botProfiles['Loose-passive'],action:ActionObservation['action']='call')=>holdingLikelihood({action,board,context:ctx,profile},hole,strength)

test('river high card no longer routinely calls substantial wagers, including loose/aggressive profiles',()=>{
 const previous={...context,riverPolicy:undefined}
 assert.ok(prob(air,dry,previous)>.6)
 for(const style of botStyles){
  const profile=botProfiles[style]
  assert.ok(prob(air,dry,context,profile)<.01,style)
  assert.ok(prob(air,dry,context,profile,'fold')>.97,style)
  const cheap={...context,pot:200,call:2}
  assert.ok(prob(air,dry,cheap,profile)>prob(air,dry,context,profile),style)
  const multi={...cheap,strategy:{...context.strategy!,opponents:4}}
  assert.ok(prob(air,dry,multi,profile)<prob(air,dry,cheap,profile),style)
  assert.ok(prob(air,dry,context,profile,'raise')<.02,style)
 }
 assert.ok(prob(air,dry,{...context,call:2},botProfiles['Loose-passive'])>prob(air,dry,{...context,call:2},botProfiles['Tight-passive']))
})

test('board-only pairs/trips and a dry ace are not actual made hands; wet boards reduce weaker made-hand credibility',()=>{
 assert.equal(riverHolding(air,['Ks','9h','9d','4c','2s'])?.boardOnly,true)
 assert.equal(riverHolding(air,['Ks','9h','9d','9c','2s'])?.boardOnly,true)
 const blocker=riverHolding(['Ah','Qc','Jd','3s'],['Kh','9h','4h','7c','2d'])!
 assert.equal(blocker.category,0)
 assert.equal(blocker.blocker,true)
 assert.ok(prob(['Ah','Qc','Jd','3s'],['Kh','9h','4h','7c','2d'])<.01)
 const flush:CardCode[]=['Ah','Jh','8c','3d']
 assert.ok(riverHolding(flush,['Kh','9h','4h','7c','2s'])!.credibility>riverHolding(flush,['Kh','9h','4h','7c','7s'])!.credibility)
 assert.ok(prob(pair,dry)>prob(air,dry)*20)
 assert.ok(prob(pair,dry)>prob(pair,dry,{...context,strategy:{...context.strategy!,opponents:3}}))
})

test('unambiguous nuts never fold to any price; legit weaker bluff catches are sensitive to bet sizing',()=>{
 const profile=botProfiles['Tight-aggressive']
 assert.equal(riverHolding(set,dry)?.nuts,true)
 const maxCrowd={...context,strategy:{...context.strategy!,opponents:9}}
 assert.equal(prob(set,dry,maxCrowd,profile,'fold'),0)
 assert.ok(prob(set,dry,context,profile,'raise')>.25)
 assert.ok(prob(pair,dry,{...context,call:10})>prob(pair,dry,context))
 assert.ok(prob(pair,dry,context)>prob(pair,dry,context,profile))
 assert.equal(riverHolding(['8d','Td','Ah','Qc'],['Ks','9h','7d','6c','2s'])?.nuts,true)
})

test('river legal action partitions, versioned replay and eligible-pot price are consistent',()=>{
 for(const hole of [air,pair,set])for(const check of [true,false])for(const canAggress of [true,false]){
  const ctx:ActionContext={...context,check,call:check?0:100,canAggress,aggressive:check?'bet':'raise'}
  const actions=['fold','call','check','bet','raise'] as const
  const total=actions.reduce((sum,action)=>sum+prob(hole,dry,ctx,botProfiles.Aggressive,action),0)
  assert.ok(Math.abs(total-1)<1e-12)
  if(!canAggress)assert.equal(prob(hole,dry,ctx,botProfiles.Aggressive,ctx.aggressive),0)
 }
 const old={...context,riverPolicy:undefined},v=strength(air,dry,true),p=botProfiles['Loose-passive']
 assert.throws(()=>actionThresholds(context,p,v),/holding assessment/)
 assert.equal(prob(air,dry,old,p),actionLikelihood({action:'call',board:dry,context:old,profile:p},v))
 assert.notEqual(prob(air,dry,old,p),prob(air,dry,context,p))
 assert.equal(riverCallPrice(cappedRiver().betting,5),5/45)
})

test('live bot actions and selected-wager simulations use the same new policy without leaking cards',()=>{
 const {hand}=nutValueBetSession()
 hand.scenario.board=dry
 hand.scenario.seats[0].cards=['Kh','Kd','8c','6s']
 hand.scenario.seats[1].cards=air
 const state=playAction(hand.betting,1,'bet',30)
 const p=botProfiles['Loose-passive'],betHand={...hand,betting:state}
 const move=botMoveForHand(betHand,'Loose-passive',()=>.5)
 assert.equal(move.action,'fold')
 assert.equal(move.observation?.context.riverPolicy,RIVER_POLICY_VERSION)
 assert.deepEqual(move.observation?.board,dry)
 assert.equal('hole' in move.observation!,false)
 assert.equal('credibility' in move.observation!.context,false)
 const expected=holdingLikelihood({...move.observation!,action:'call'},air,strength)
 const n=1000
 let calls=0
 for(let i=0;i<n;i++)if(botMoveForHand(betHand,'Loose-passive',()=> (i+.5)/n).action==='call')calls++
 assert.ok(Math.abs(calls/n-expected)<=1/n)
 // Synthetic public dead cards make the only possible villain holding known to
 // the test (not supplied as their cards) so response odds can be checked.
 const view=publicEquityScenario(hand,1)
 view.deadCards=deck.filter(c=>![...dry,...hand.scenario.seats[0].cards,...air].includes(c))
 const evidence=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,evidence,'Loose-passive',{2:p},1000,21,30,false)
 const row=rows.find(r=>r.action==='bet'&&r.risk===30)!
 assert.ok(Math.abs(row.responses[0].call-expected)<.015)
 assert.ok(row.responses[0].fold>.97)
})

test('conditioned new observations use holding rank but preserve old scalar action likelihood',()=>{
 const o:ActionObservation={action:'call',board:dry,context,profile:botProfiles['Loose-passive']}
 const legacy={...o,context:{...context,riverPolicy:undefined}}
 const before=actionThresholds(legacy.context,legacy.profile,strength(air,dry,true))
 assert.equal(holdingLikelihood(legacy,air,strength),Math.max(0,before.foldCut-before.aggression))
 assert.ok(holdingLikelihood(o,air,strength)<holdingLikelihood(o,pair,strength))
})
