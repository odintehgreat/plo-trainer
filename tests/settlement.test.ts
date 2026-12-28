import test from 'node:test'
import assert from 'node:assert/strict'
import {sidePots,settleHand} from '../src/engine/settlement.ts'
import {startBetting} from '../src/engine/betting.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
test('main and side pot eligibility and payouts conserve chips',()=>{
 const scenario=addSeat(presetScenario())
 scenario.board=['9h','8h','2d','3c','4s']
 scenario.seats[2].cards=['2s','2h','5c','6c']
 const state={...startBetting(scenario),street:'River' as const,actorId:null,players:[{id:1,starting:200,remaining:100,total:100,street:0},{id:2,starting:200,remaining:150,total:50,street:0},{id:3,starting:200,remaining:100,total:100,street:0}]}
 assert.deepEqual(sidePots(state),[{amount:150,eligible:[1,2,3]},{amount:100,eligible:[1,3]}])
 const result=settleHand(state,scenario)
 assert.equal(result.players.reduce((s,p)=>s+p.stack,0),600)
 assert.equal(result.players.reduce((s,p)=>s+p.payout,0),250)
})
test('manual hand deals streets automatically and settles a checked showdown',()=>{
 let hand=beginHand(presetScenario())
 hand=actHand(hand,1,'call')
 hand=actHand(hand,2,'check')
 assert.equal(hand.betting.street,'Flop')
 assert.equal(hand.scenario.board.filter(Boolean).length,3)
 for(let i=0;i<6;i++)hand=actHand(hand,hand.betting.actorId!,'check')
 assert.ok(hand.result)
 assert.equal(hand.result.players.reduce((s,p)=>s+p.stack,0),400)
})
