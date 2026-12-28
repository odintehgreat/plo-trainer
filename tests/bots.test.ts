import test from 'node:test'
import assert from 'node:assert/strict'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {runBots,actorLegal,callOdds,botStyles} from '../src/engine/bots.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
test('heads-up immediate pot odds',()=>{
 const hand=beginHand(presetScenario())
 assert.deepEqual(callOdds(hand.betting),{call:1,pot:3,threshold:0.25})
})
test('bots complete legal hands across table sizes',()=>{
 for(const count of [2,6,10])for(const style of botStyles){
 let scenario=presetScenario()
 while(scenario.seats.length<count)scenario=addSeat(scenario)
 const random=seededRandom(count)
 let hand=beginHand(scenario,random)
 for(let i=0;i<500&&!hand.result;i++){
 hand=runBots(hand,style,random).hand
 if(!hand.result&&hand.betting.actorId===scenario.heroId){
 const legal=actorLegal(hand.betting)!
 hand=actHand(hand,scenario.heroId,legal.check?'check':'call',0,random)
 }
 }
 assert.ok(hand.result)
 assert.equal(hand.result.players.reduce((sum,p)=>sum+p.stack,0),count*200)
 }
})
