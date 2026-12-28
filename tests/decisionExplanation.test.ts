import {test} from 'node:test'
import assert from 'node:assert/strict'
import {explainDecision,type ExplainableEstimate} from '../src/engine/decisionExplanation.ts'
const row=(action:string,risk:number,ev:number,branches:ExplainableEstimate['branchEV'],futureDelta=0):ExplainableEstimate=>({action,risk,ev,margin:1,effectiveSamples:500,branchEV:branches,futureDelta,allFold:0,reraise:0,responses:[]})
test('EV difference decomposes into actual weighted outcomes, including offsets',()=>{
 const call=row('call',2,4,{uncontested:0,contested:5,aggression:-1})
 const raise=row('raise',6,10,{uncontested:7,contested:4,aggression:-2},1)
 call.responses=[{id:2,fold:.1,call:.8,raise:.1,reached:1}]
 raise.responses=[{id:2,fold:.7,call:.2,raise:.1,reached:.8}]
 const e=explainDecision([call,raise])!
 assert.equal(e.best.action,'raise');assert.equal(e.other.action,'call')
 assert.equal(e.gap,6);assert.equal(e.separated,true)
 assert.equal(e.drivers[0].key,'uncontested');assert.equal(e.drivers[0].delta,7)
 assert.equal(e.drivers.reduce((sum,d)=>sum+d.delta,0),e.gap)
 assert.equal(e.opponent?.id,2)
 assert.ok(Math.abs(e.opponent!.best-e.opponent!.other)>=.05)
})
test('uncertain comparisons remain descriptive and low ESS suppresses them',()=>{
 const call=row('call',2,-1,{uncontested:0,contested:-1,aggression:0})
 const e=explainDecision([call])!
 assert.equal(e.best.action,'fold');assert.equal(e.separated,false)
 assert.equal(e.drivers.reduce((s,d)=>s+d.delta,0),1)
 assert.equal(explainDecision([{...call,effectiveSamples:199}]),null)
})
