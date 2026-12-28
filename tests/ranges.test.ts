import test from 'node:test'
import assert from 'node:assert/strict'
import { enumerateRange,rangeWeight,createRangeSampler,matchesClass } from '../src/engine/ranges.ts'
test('class overlap adds weights',()=>{
 const cards=['As','Ah','Ks','Kh'] as const
 assert.equal(rangeWeight([...cards],[{handClass:'AAxx',weight:20},{handClass:'Double-suited',weight:30}]),50)
 assert.equal(matchesClass(['As','2h','3d','4c'],'Rundown'),true)
})
test('fixed cards and blockers constrain unordered combinations',()=>{
 const hands=enumerateRange([{handClass:'AAxx',weight:1}],['Ad','Ac'],['As','Ah','Ks'])
 assert.equal(hands.length,47)
 assert.ok(hands.every(h=>h.cards.includes('As')&&!h.cards.includes('Ad')))
})
test('weighted sampler uses cumulative relative weights',()=>{
 const hands=[{cards:['As','Ah','Ks','Kh'] as const,weight:1},{cards:['2s','2h','3s','3h'] as const,weight:3}].map(h=>({cards:[...h.cards],weight:h.weight}))
 assert.deepEqual(createRangeSampler(hands,()=>0.24)(),hands[0].cards)
 assert.deepEqual(createRangeSampler(hands,()=>0.25)(),hands[1].cards)
})
