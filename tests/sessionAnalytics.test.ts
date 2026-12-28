import test from 'node:test'
import assert from 'node:assert/strict'
import {sessionAnalytics} from '../src/engine/sessionAnalytics.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario} from '../src/engine/scenario.ts'
test('folded hand counts blinds as loss but not voluntary participation',()=>{
 const hand=actHand(beginHand(presetScenario()),1,'fold')
 const a=sessionAnalytics([{number:1,hand,history:[{id:1,street:'Preflop',action:'fold',amount:0}],checkpoints:[]}])
 assert.equal(a.hands,1);assert.equal(a.vpip,0);assert.equal(a.pfr,0)
 assert.equal(a.net,hand.result!.players.find(p=>p.id===1)!.stack-hand.betting.players.find(p=>p.id===1)!.starting)
})
