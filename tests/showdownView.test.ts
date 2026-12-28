import test from 'node:test'
import assert from 'node:assert/strict'
import {winningCombination} from '../src/engine/showdownView.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {actorLegal} from '../src/engine/bots.ts'
test('winning highlights are unavailable before showdown or after uncontested fold',()=>{
 const hand=beginHand(presetScenario())
 assert.equal(winningCombination(hand,1),null)
 assert.equal(winningCombination(actHand(hand,1,'fold'),2),null)
})
test('showdown highlights exactly two hole and three board cards for each winner',()=>{
 let hand=beginHand(presetScenario())
 while(!hand.result){
 const legal=actorLegal(hand.betting)!
 hand=actHand(hand,hand.betting.actorId!,legal.check?'check':'call')
 }
 for(const id of hand.result.awards.flatMap(a=>a.winners)){
 const combo=winningCombination(hand,id)!
 assert.equal(combo.hole.length,2)
 assert.equal(combo.board.length,3)
 }
})
