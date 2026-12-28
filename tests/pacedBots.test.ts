import test from 'node:test'
import assert from 'node:assert/strict'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
import {runBots} from '../src/engine/bots.ts'
test('single-step bot playback matches batch with the same random stream',()=>{
 const play=(limit:number)=>{
 const random=seededRandom(123)
 let hand=actHand(beginHand(presetScenario(),random),1,'call',0,random)
 const moves=[]
 while(!hand.result&&hand.betting.actorId!==null&&hand.betting.actorId!==hand.scenario.heroId){
 const next=runBots(hand,'Balanced',random,limit);hand=next.hand;moves.push(...next.moves)
 }
 return {hand,moves}
 }
 assert.deepEqual(play(1),play(100))
})
