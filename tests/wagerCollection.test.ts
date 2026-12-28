import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startBetting,playAction,advanceRound} from '../src/engine/betting.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {collectedWagers} from '../src/components/wagerCollection.ts'
test('collects actual contributions including final call and skips non-transitions',()=>{
 const start=startBetting(presetScenario())
 const raised=playAction(start,start.actorId!,'raise',5)
 const called=playAction(raised,raised.actorId!,'call')
 const flop=advanceRound(called)
 assert.deepEqual(collectedWagers(start,raised,false,false,1),[])
 assert.deepEqual(collectedWagers(raised,flop,false,false,1).map(w=>w.amount),[6,6])
 assert.deepEqual(collectedWagers(raised,flop,false,false,2),[])
})
test('fold settlement does not animate refunded unmatched chips',()=>{
 const start=startBetting(presetScenario())
 const raised=playAction(start,start.actorId!,'raise',5)
 const folded=playAction(raised,raised.actorId!,'fold')
 assert.deepEqual(collectedWagers(raised,folded,false,true,1).map(w=>w.amount),[2,2])
 assert.deepEqual(collectedWagers(raised,folded,true,true,1),[])
})
