import test from 'node:test'
import assert from 'node:assert/strict'
import {startBetting,contribute,nextStreet,pot} from '../src/engine/betting.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
test('heads-up blind posting and short stack',()=>{
 const scenario=presetScenario();scenario.seats[1].stack=1
 const state=startBetting(scenario)
 assert.equal(pot(state),2)
 assert.equal(state.players[1].remaining,0)
 assert.throws(()=>contribute(state,2,1))
})
test('multiway street transitions conserve chips and reset street contributions',()=>{
 const scenario=addSeat(presetScenario())
 let state=startBetting(scenario)
 assert.deepEqual(state.players.map(p=>p.street),[0,1,2])
 state=contribute(state,1,6)
 assert.equal(pot(state),9)
 state=nextStreet(state)
 assert.equal(state.street,'Flop')
 assert.equal(pot(state),9)
 assert.ok(state.players.every(p=>p.street===0&&p.remaining+p.total===p.starting))
 assert.equal(nextStreet(nextStreet(nextStreet(state))).street,'River')
})
