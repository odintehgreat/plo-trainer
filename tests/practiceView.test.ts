import test from 'node:test'
import assert from 'node:assert/strict'
import {visiblePracticeCards} from '../src/engine/practiceView.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario} from '../src/engine/scenario.ts'
test('practice view hides opponent cards before and after fold-only settlement',()=>{
 const hand=beginHand(presetScenario())
 assert.deepEqual(visiblePracticeCards(hand,2),[null,null,null,null])
 assert.deepEqual(visiblePracticeCards(hand,1),hand.scenario.seats[0].cards)
 assert.deepEqual(visiblePracticeCards(hand,2,true),hand.scenario.seats[1].cards)
 const ended=actHand(hand,1,'fold')
 assert.deepEqual(visiblePracticeCards(ended,2),[null,null,null,null])
})
