import test from 'node:test'
import assert from 'node:assert/strict'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {nextSessionConfig,autoDealReady,AUTO_DEAL_DELAY_MS} from '../src/engine/session.ts'
test('next hand preserves settled stacks and rotates dealer',()=>{
 const hand=actHand(beginHand(presetScenario()),1,'fold')
 const next=nextSessionConfig(hand,200)
 assert.equal(next.added,0)
 assert.notEqual(next.scenario.dealerId,hand.scenario.dealerId)
 assert.deepEqual(next.scenario.seats.map(s=>s.stack),hand.result!.players.map(p=>p.stack))
 assert.equal(next.scenario.seats.reduce((n,s)=>n+s.stack!,0),400)
})
test('busted opponent rebuys or leaves; busted hero stops',()=>{
 const hand=actHand(beginHand(presetScenario()),1,'fold')
 const busted={...hand,result:{...hand.result!,players:hand.result!.players.map(p=>({...p,stack:p.id===1?400:0}))}}
 assert.equal(nextSessionConfig(busted,100).added,100)
 assert.throws(()=>nextSessionConfig(busted,0))
 const heroBusted={...busted,result:{...busted.result,players:busted.result.players.map(p=>({...p,stack:p.id===1?0:400}))}}
 assert.throws(()=>nextSessionConfig(heroBusted,100))
})

test('auto-deal requires a settled and fully displayed winner, active visible workspace and continuing session',()=>{
 const ready={enabled:true,continuous:true,active:true,visible:true,settled:true,revealing:false,reviewing:false,paused:false,canContinue:true}
 assert.equal(AUTO_DEAL_DELAY_MS,2000)
 assert.equal(autoDealReady(ready),true)
 for(const key of Object.keys(ready) as (keyof typeof ready)[])assert.equal(autoDealReady({...ready,[key]:!ready[key]}),false,key)
})
