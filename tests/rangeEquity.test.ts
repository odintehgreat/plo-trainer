import test from 'node:test'
import assert from 'node:assert/strict'
import { createWeightedCompletionSampler } from '../src/engine/rangeEquity.ts'
import { seededRandom } from '../src/engine/partialEquity.ts'
import { prepareEquity,presetScenario } from '../src/engine/scenario.ts'
test('known hand versus AAxx range respects fixed cards and dead cards',()=>{
 const sample=createWeightedCompletionSampler({players:[['Ks','Kh','2c','3d'],['As']],board:['4s','5h','6d'],deadCards:['Ah'],ranges:[null,[{handClass:'AAxx',weight:1}]]},seededRandom(42))
 for(let i=0;i<100;i++){
   const s=sample()
   assert.equal(s.players[1].filter(c=>c[0]==='A').length>=2,true)
   assert.equal(new Set([...s.players.flat(),...s.board,'Ah']).size,14)
 }
})
test('two weighted ranges never share cards',()=>{
 const sample=createWeightedCompletionSampler({players:[[],[]],board:['2s','3h','4d','5c','6s'],ranges:[[{handClass:'AAxx',weight:1}],[{handClass:'Double-suited',weight:1}]]},seededRandom(9))
 for(let i=0;i<100;i++){
   const s=sample()
   assert.equal(new Set([...s.players.flat(),...s.board]).size,13)
   assert.ok(s.players[0].filter(c=>c[0]==='A').length>=2)
   assert.equal(new Set(s.players[1].map(c=>c[1])).size,2)
 }
})
test('empty range fails explicitly and preparation retains rules',()=>{
 assert.throws(()=>createWeightedCompletionSampler({players:[[],[]],board:[],ranges:[[],null]},seededRandom(1)),/no legal combinations/)
 const scenario=presetScenario()
 scenario.seats[1].range=[{handClass:'AAxx',weight:20}]
 assert.deepEqual(prepareEquity(scenario).input?.ranges,[null,scenario.seats[1].range])
})
