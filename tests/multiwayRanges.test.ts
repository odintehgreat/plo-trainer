import test from 'node:test'
import assert from 'node:assert/strict'
import { createWeightedCompletionSampler } from '../src/engine/rangeEquity.ts'
import { seededRandom } from '../src/engine/partialEquity.ts'
import { rangeComposition } from '../src/engine/rangeComposition.ts'
import type { EquityInput } from '../src/engine/scenario.ts'
test('ten seats with mixed constrained and uniform ranges complete without collisions',()=>{
 const input:EquityInput={players:Array.from({length:10},()=>[]),board:['2s','3h','4d'],deadCards:['5c'],ranges:Array.from({length:10},(_,i)=>i===0?[{handClass:'AAxx',weight:100}]:i===1?[{handClass:'Double-suited',weight:100}]:[{handClass:'Any hand',weight:100}])}
 const sample=createWeightedCompletionSampler(input,seededRandom(77))
 for(let i=0;i<100;i++){
   const result=sample()
   assert.equal(new Set([...result.players.flat(),...result.board,'5c']).size,46)
   assert.ok(result.players[0].filter(c=>c[0]==='A').length>=2)
   assert.equal(result.players[1].filter(c=>c[1]===result.players[1][0][1]).length,2)
 }
})
test('impossible three AAxx ranges fail rather than biasing samples',()=>{
 const sample=createWeightedCompletionSampler({players:[[],[],[]],board:[],ranges:Array.from({length:3},()=>[{handClass:'AAxx',weight:1}])},seededRandom(8))
 assert.throws(sample,/Unable to sample compatible ranges/)
})
test('composition is weighted and overlapping classes are not exclusive',()=>{
 const result=rangeComposition([{cards:['As','Ah','Ks','Kh'],weight:3},{cards:['2s','3h','4d','5c'],weight:1}])
 assert.equal(result.ranks.find(r=>r.label==='A')?.percent,75)
 assert.equal(result.suits.find(r=>r.label==='Double-suited')?.percent,75)
 assert.equal(result.pairs.find(r=>r.label==='Unpaired')?.percent,25)
 assert.equal(result.classes.find(r=>r.label==='AAxx')?.percent,75)
})
