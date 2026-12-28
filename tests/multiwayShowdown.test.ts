import {test} from 'node:test'
import assert from 'node:assert/strict'
import {multiwayShowdown} from './fixtures/multiwayShowdown.ts'
import {centralPots} from '../src/components/potPresentation.ts'
import {visiblePracticeCards} from '../src/engine/practiceView.ts'
import {showdownOrder,winningCombination} from '../src/engine/showdownView.ts'
import {pot,startBetting} from '../src/engine/betting.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
import {settleHand,sidePots} from '../src/engine/settlement.ts'
test('legal multiway all-in: three separate winners, folded player hidden, uncalled chips returned',()=>{
 const {session,completed,call}=multiwayShowdown()
 assert.equal(call,9)
 assert.equal(session.hand.betting.actorId,5)
 assert.deepEqual(centralPots(session.hand),[])
 assert.equal(completed.betting.street,'River')
 assert.equal(pot(completed.betting),48)
 assert.deepEqual(completed.result!.awards,[
 {amount:20,eligible:[1,2,3,5],winners:[1]},
 {amount:18,eligible:[2,3,5],winners:[2]},
 {amount:10,eligible:[3,5],winners:[5]}])
 assert.deepEqual(completed.result!.players.map(p=>p.stack),[20,18,4,100,10])
 assert.equal(completed.result!.players.reduce((s,p)=>s+p.stack,0),152)
 assert.deepEqual(centralPots(completed).map(p=>p.amount),[20,18,10])
 assert.ok(centralPots(completed).every(p=>!('winners' in p)))
 assert.deepEqual(showdownOrder(completed),[2,3,1])
 assert.deepEqual(visiblePracticeCards(completed,4),[null,null,null,null])
 assert.deepEqual(visiblePracticeCards(session.hand,1),[null,null,null,null])
 for(const id of [1,2,5]){const w=winningCombination(completed,id)!;assert.equal(w.hole.length,2);assert.equal(w.board.length,3)}
})
test('central piles exclude live wagers, collect at the street transition',()=>{
 let h=beginHand(presetScenario())
 assert.equal(pot(h.betting),3);assert.deepEqual(centralPots(h),[])
 h=actHand(h,1,'call');h=actHand(h,2,'check')
 assert.equal(h.betting.street,'Flop');assert.deepEqual(centralPots(h),[{amount:4,eligible:[1,2]}])
 h=actHand(h,h.betting.actorId!,'bet',2)
 assert.equal(pot(h.betting),6);assert.equal(centralPots(h)[0].amount,4)
})
test('folded contribution tiers with identical eligibility form one pot before odd-chip splitting',()=>{
 let scenario=presetScenario()
 for(let i=0;i<3;i++)scenario=addSeat(scenario)
 scenario.board=['Ac','Kd','Qh','2s','3c']
 scenario.seats[0].cards=['Js','Ts','4h','5h'];scenario.seats[1].cards=['Jh','Th','6c','7c']
 scenario.seats[2].cards=['As','Ks','8h','9h'];scenario.seats[3].cards=['Ad','Kh','8d','9d'];scenario.seats[4].cards=['Ah','Kc','8c','9c']
 const totals=[4,4,1,2,3]
 const state={...startBetting(scenario),street:'River' as const,actorId:null,players:totals.map((total,i)=>({id:i+1,starting:10,remaining:10-total,street:0,total,folded:i>=2}))}
 assert.deepEqual(sidePots(state),[{amount:14,eligible:[1,2]}])
 const result=settleHand(state,scenario)
 assert.deepEqual(result.players.map(p=>p.payout),[7,7,0,0,0])
})

test('ten seats can retain nine real, non-overlapping contribution tiers',()=>{
 let scenario=presetScenario()
 for(let i=0;i<8;i++)scenario=addSeat(scenario)
 const totals=[1,2,3,4,5,6,7,8,9,9]
 const betting={...startBetting(scenario),street:'Flop' as const,players:totals.map((total,i)=>({id:i+1,starting:10,remaining:10-total,street:0,total}))}
 const piles=centralPots({scenario,betting})
 assert.deepEqual(piles.map(p=>p.amount),[10,9,8,7,6,5,4,3,2])
 assert.equal(piles.reduce((sum,p)=>sum+p.amount,0),pot(betting))
 assert.deepEqual(piles.map(p=>p.eligible.length),[10,9,8,7,6,5,4,3,2])
})
