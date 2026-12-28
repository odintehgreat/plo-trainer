import test from 'node:test'
import assert from 'node:assert/strict'
import {startBetting,playAction,advanceRound,pot,legalActions} from '../src/engine/betting.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
test('heads-up order reverses after flop and rounds require all responses',()=>{
 let s=startBetting(presetScenario())
 assert.equal(s.actorId,1)
 assert.throws(()=>playAction(s,2,'check'))
 assert.throws(()=>advanceRound(s))
 s=playAction(s,1,'call')
 assert.equal(s.actorId,2)
 s=playAction(s,2,'check')
 assert.equal(s.actorId,null)
 s=advanceRound(s)
 assert.equal(s.actorId,2)
})
test('short all-in does not reopen a prior caller and uncalled chips return',()=>{
 const scenario=addSeat(presetScenario())
 scenario.seats[2].stack=3
 let s=startBetting(scenario)
 s=playAction(s,1,'call')
 s=playAction(s,2,'call')
 s=playAction(s,3,'raise',1)
 assert.equal(s.actorId,1)
 assert.equal(legalActions(s,1)?.max,null)
 s=playAction(s,1,'call')
 s=playAction(s,2,'fold')
 assert.equal(s.actorId,null)
 assert.equal(pot(s),8)
})
test('fold to raise returns unmatched chips',()=>{
 let s=startBetting(presetScenario())
 s=playAction(s,1,'raise',5)
 s=playAction(s,2,'fold')
 assert.equal(pot(s),4)
 assert.equal(s.players[0].remaining,198)
 assert.equal(s.actorId,null)
})
