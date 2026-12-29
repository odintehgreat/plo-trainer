import test from 'node:test'
import assert from 'node:assert/strict'
import {buildRiverRaiseCase} from '../src/engine/forumCases.ts'
import {actorLegal} from '../src/engine/bots.ts'
import {pot} from '../src/engine/betting.ts'
test('real incomplete forum decision reconstructs legal public amounts and no private opponent cards or outcome',()=>{
 const {hand,history}=buildRiverRaiseCase()
 assert.equal(hand.betting.actorId,2)
 assert.equal(hand.betting.street,'River')
 assert.equal(pot(hand.betting),10000)
 assert.equal(actorLegal(hand.betting)?.call,5000)
 assert.equal(hand.scenario.seats.filter(s=>s.id!==2).flatMap(s=>s.cards).filter(Boolean).length,0)
 assert.equal(history.some(m=>!!m.observation),false)
 assert.equal('result' in hand,false)
})
