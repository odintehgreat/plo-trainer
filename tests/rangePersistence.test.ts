import test from 'node:test'
import assert from 'node:assert/strict'
import { rangeCoverage,validRangeRules } from '../src/engine/ranges.ts'
import { presetScenario } from '../src/engine/scenario.ts'
import { parseLibrary,exportLibrary,importLibrary } from '../src/engine/scenarioLibrary.ts'
test('coverage uses conditional combination denominator',()=>{
 assert.deepEqual(rangeCoverage(3,60,4,2),{possible:6,coverage:50,averageWeight:20})
 assert.equal(rangeCoverage(0,0,1,0).possible,0)
 assert.equal(rangeCoverage(1,100,0,4).coverage,100)
})
test('independent seat ranges survive scenario export and import',()=>{
 const scenario=presetScenario()
 scenario.seats[0].range=[{handClass:'AAxx',weight:25}]
 scenario.seats[1].range=[{handClass:'Double-suited',weight:80}]
 const entries=[{id:'1',name:'Ranges',scenario,trials:5000}]
 assert.deepEqual(importLibrary(exportLibrary(entries),[],()=> '2'),entries)
 assert.equal(validRangeRules([{handClass:'AAxx',weight:-1}]),false)
 assert.equal(validRangeRules([{handClass:'AAxx',weight:1},{handClass:'AAxx',weight:2}]),false)
 assert.equal(parseLibrary(JSON.stringify([{...entries[0],scenario:{...scenario,seats:[{...scenario.seats[0],range:[{handClass:'bad',weight:1}]},scenario.seats[1]]}}])).length,0)
})
