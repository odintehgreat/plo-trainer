import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projectCall} from '../src/engine/callProjection.ts'
import {callSettlementEV} from '../src/engine/callSettlementEV.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import type {BettingState} from '../src/engine/betting.ts'
import {cappedRiver} from './fixtures/cappedCall.ts'

test('short stack price excludes an inaccessible side pot',()=>{
 const {betting}=cappedRiver()
 const p=projectCall(betting)!
 assert.equal(p.call,5);assert.equal(p.cost,5)
 assert.equal(p.eligibleTotal,45);assert.equal(p.ineligibleTotal,30);assert.equal(p.total,75)
 assert.equal(p.breakEven,5/45)
 assert.deepEqual(p.pots.map(x=>[x.amount,x.canWin,x.eligible]),[[45,true,[1,2,3]],[30,false,[2,3]]])
})
test('pot-specific payout shares and EV use only public holdings',()=>{
 const h=cappedRiver(),view=publicEquityScenario(h,1),e=publicActionInference(h,view,[])
 const r=callSettlementEV(view,h.betting,e,100,17)
 assert.equal(r.ev,40);assert.equal(r.expectedPayout,45);assert.equal(r.ess,100)
 assert.deepEqual(r.pots.map(p=>[p.amount,p.expectedPayout,p.share]),[[45,45,1],[30,0,0]])
 assert.throws(()=>callSettlementEV(h.scenario,h.betting,e,1),/hidden opponents/)
 const hidden={...h,scenario:{...h.scenario,seats:h.scenario.seats.map(s=>s.id===1?s:{...s,cards:[null,null,null,null] as [null,null,null,null]})}}
 const r2=callSettlementEV(publicEquityScenario(hidden,1),h.betting,e,100,17)
 assert.deepEqual(r,r2)
})
test('projection matches outstanding bets, caps stacks, and respects short blind price',()=>{
 const h=cappedRiver()
 const state:BettingState={...h.betting,players:[{id:1,starting:100,remaining:90,total:10,street:0},{id:2,starting:15,remaining:0,total:15,street:5},{id:3,starting:15,remaining:0,total:15,street:5}],currentBet:20}
 const p=projectCall(state)!
 assert.equal(p.call,5);assert.equal(p.eligibleTotal,45)
 const live:BettingState={...h.betting,players:[{id:1,starting:100,remaining:90,total:10,street:0},{id:2,starting:100,remaining:70,total:30,street:20},{id:3,starting:15,remaining:5,total:10,street:0}]}
 const q=projectCall(live)!
 assert.equal(q.call,20);assert.equal(q.eligibleTotal,75);assert.equal(q.pots.length,2)
 assert.equal(projectCall({...state,actorId:null}),null)
})
test('conditioned per-pot returns remain consistent under importance weights',()=>{
 const h=cappedRiver(),view=publicEquityScenario(h,1)
 const observation={action:'raise' as const,board:[] as [],context:{check:false,call:2,canAggress:true,aggressive:'raise' as const,pot:6},profile:{aggression:.45,fold:.3}}
 const r=callSettlementEV(view,h.betting,{live:[[],[observation],[]],folded:[]},250,17)
 assert.ok(Math.abs(r.ev-40)<1e-9)
 assert.ok(Math.abs(r.expectedPayout-45)<1e-9)
 assert.ok(Math.abs(r.pots[0].share-1)<1e-9)
 assert.ok(r.ess>0&&r.ess<=250+1e-9)
})
