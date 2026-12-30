import test from 'node:test'
import assert from 'node:assert/strict'
import {RIVER_POLICY_VERSION} from '../src/engine/riverPolicy.ts'
import {opponentContext,observedOften} from '../src/engine/opponentContext.ts'
import {botProfiles,type BotMove} from '../src/engine/bots.ts'
import {settleHand} from '../src/engine/settlement.ts'
import {nutValueBetSession} from './fixtures/nutValueBet.ts'
import type {ArchivedHand} from '../src/engine/sessionArchive.ts'
import {addHandEvidence,classifyHolding,emptyHandEvidence,finishHandEvidence,rescaleHandEvidence} from '../src/engine/responseHandEvidence.ts'
import {bestMadeHand} from '../src/engine/madeHand.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import type {CardCode} from '../src/engine/cards.ts'

test('comparable history counts first opportunity per completed hand, excludes changed policies, forced checks and crowd/street mismatches',()=>{
 const {hand}=nutValueBetSession(),profile=botProfiles.Passive
 const move=(action:BotMove['action'],check:boolean,canAggress=true):BotMove=>({id:2,action,amount:check?0:5,street:'River',observation:{action,board:[],profile,context:{riverPolicy:RIVER_POLICY_VERSION,check,call:check?0:5,canAggress,pot:30,aggressive:check?'bet':'raise',strategy:{street:'River',opponents:1,position:1,spr:2}}}})
 const done={...hand,result:settleHand({...hand.betting,actorId:null},hand.scenario)}
 const archive=(history:BotMove[],number:number):ArchivedHand=>({number,hand:done,history,checkpoints:[]})
 const check=move('check',true),call=move('call',false),fold=move('fold',false)
 const wrong={...check,observation:{...check.observation!,profile:botProfiles.Aggressive}}
 const crowd={...check,observation:{...check.observation!,context:{...check.observation!.context,strategy:{...check.observation!.context.strategy!,opponents:2}}}}
 const legacy={...check,observation:{...check.observation!,context:{...check.observation!.context,riverPolicy:undefined}}}
 const past=[archive([legacy,move('check',true,false),check,move('bet',true),call,fold],1),archive([wrong,crowd,{...check,street:'Turn'},fold],2),{...archive([check,call],3),hand}]
 const o=opponentContext(hand.betting,hand.scenario,'Passive',{},past)[2]
 assert.deepEqual(o.observed,{check:{hits:1,opportunities:1},fold:{hits:1,opportunities:2},call:{hits:1,opportunities:2},raise:{hits:0,opportunities:2}})
 assert.equal(o.label,'Passive')
 assert.equal(o.hud,undefined) // fabricated metadata-only fixture is not a legal HUD hand
 assert.equal(observedOften(o.observed.check),false)
 assert.equal(observedOften({hits:20,opportunities:20}),true)
 assert.equal(observedOften({hits:12,opportunities:20}),false)
 assert.equal(opponentContext(hand.betting,hand.scenario,'Passive',{},[])[2].observed.check.opportunities,0)
})

test('holding evidence uses subset-weighted ESS, requires reach, rescales correctly, and never counts ties as worse',()=>{
 const m=emptyHandEvidence()
 addHandEvidence(m,{draw:true,worse:true},'fold',2)
 rescaleHandEvidence(m,.5)
 addHandEvidence(m,{draw:true,worse:true},'call',1)
 addHandEvidence(m,{draw:false,worse:false},'call',2)
 addHandEvidence(m,null,'fold',100)
 const e=finishHandEvidence(m,5)
 assert.deepEqual(e,{drawEffectiveSamples:2,drawFoldRate:.5,drawFoldPath:.2,callEffectiveSamples:1.8,worseAmongCalls:1/3,worseCallPath:.2})
 const board:CardCode[]=['As','9h','4h']
 const hero:CardCode[]=['Ah','Ad','Kc','Qc']
 assert.deepEqual(classifyHolding(['Kh','Qh','Jd','2c'],board,bestMadeHand(hero,board)),{draw:true,worse:true})
 assert.equal(classifyHolding(hero,board,bestMadeHand(hero,board))?.worse,false)
 assert.equal(classifyHolding(hero,[],null),null)
})

test('response model reports sampled weaker calls for river nuts, independent of actual hidden cards',()=>{
 const {hand,overrides}=nutValueBetSession(),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,evidence,'Passive',overrides,600,42,undefined,false)
 const r=rows.filter(r=>r.action==='bet').at(-1)!.responses[0],h=r.handEvidence!
 assert.ok(h.callEffectiveSamples>=200)
 assert.ok(h.worseAmongCalls>.95)
 assert.ok(Math.abs(h.worseCallPath-r.reached*r.call*h.worseAmongCalls)<1e-9)
 assert.equal(h.drawEffectiveSamples,0)
 const altered={...hand,scenario:{...hand.scenario,seats:hand.scenario.seats.map(s=>s.id===2?{...s,cards:['6s','7s','8s','9s'] as CardCode[]}:s)}}
 const masked=publicEquityScenario(altered,1)
 assert.deepEqual(masked,view)
 assert.deepEqual(responseEV(masked,hand.betting,evidence,'Passive',overrides,600,42,undefined,false),rows)
})

test('flop holding evidence is tied to the selected response path and excludes future runouts',()=>{
 const {hand}=nutValueBetSession()
 hand.scenario.board=['As','Ks','Qs',null,null]
 hand.betting.street='Flop'
 const view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,evidence,'Tight-passive',{},96,22,undefined,false)
 for(const row of rows)for(const r of row.responses){
  const e=r.handEvidence!
  assert.ok(e.drawEffectiveSamples<=r.effectiveSamples+1e-9)
  assert.ok(e.callEffectiveSamples<=r.effectiveSamples+1e-9)
  assert.ok(e.drawFoldPath<=r.reached*r.fold+1e-9)
  assert.ok(e.worseCallPath<=r.reached*r.call+1e-9)
 }
 assert.ok(rows.some(row=>row.responses[0].handEvidence!.drawFoldPath>0))
})
