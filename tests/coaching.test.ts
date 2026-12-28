import test from 'node:test'
import assert from 'node:assert/strict'
import {publicEquityScenario,callEV} from '../src/engine/coaching.ts'
import {beginHand} from '../src/engine/manualHand.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
import {ownStrength,botProfiles,botStyles} from '../src/engine/bots.ts'
test('coach never receives opponent private cards or folded seats',()=>{
 const hand=beginHand(addSeat(presetScenario()))
 hand.betting.players[2].folded=true
 const view=publicEquityScenario(hand,1)
 assert.equal(view.seats.length,2)
 assert.deepEqual(view.seats[1].cards,[null,null,null,null])
 assert.deepEqual(view.seats[0].cards,hand.scenario.seats[0].cards)
 assert.equal(callEV(0.25,3,1),0)
 assert.equal(callEV(0.5,3,1),1)
})
test('bot strength is independent of other private holdings',()=>{
 const hand=beginHand(presetScenario())
 const before=ownStrength(hand,1)
 hand.scenario.seats[1].cards=[null,null,null,null]
 assert.equal(ownStrength(hand,1),before)
 for(const style of botStyles)assert.ok(botProfiles[style].aggression>0)
})
