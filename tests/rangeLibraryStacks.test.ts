import test from 'node:test'
import assert from 'node:assert/strict'
import { exportRanges,importRanges } from '../src/engine/rangeLibrary.ts'
import { effectiveStacks,validBlinds } from '../src/engine/stacks.ts'
import { presetScenario } from '../src/engine/scenario.ts'
import { exportLibrary,importLibrary } from '../src/engine/scenarioLibrary.ts'
test('range library round trip and invalid rules',()=>{
 const items=[{name:'Example',rules:[{handClass:'AAxx' as const,weight:20}]}]
 assert.deepEqual(importRanges(exportRanges(items)),items)
 assert.throws(()=>importRanges(exportRanges([{name:'Bad',rules:[{handClass:'AAxx',weight:-1}]}])))
})
test('effective stack and scenario portability',()=>{
 const scenario=presetScenario()
 scenario.blinds={small:2,big:4}
 scenario.seats[0].stack=300
 scenario.seats[1].stack=120
 assert.deepEqual(effectiveStacks(scenario,1),[{id:2,chips:120}])
 const entries=[{id:'1',name:'Stacks',scenario,trials:5000}]
 assert.deepEqual(importLibrary(exportLibrary(entries),[],()=> '2'),entries)
 assert.equal(validBlinds({small:5,big:2}),false)
})
