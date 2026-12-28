import test from 'node:test'
import assert from 'node:assert/strict'
import { findImprovements } from '../src/engine/redraws.ts'
test('top set on flop has seven immediate full house or quads improvements',()=>{
 const items=findImprovements(['As','Ah','4c','5d'],['Ad','Kd','2s'],[])
 assert.equal(items.find(x=>x.label==='Improve to Full house')?.count,6)
 assert.equal(items.find(x=>x.label==='Improve to Four of a kind')?.count,1)
})
test('backdoor flush counts unordered pairs of remaining hearts excluding straight flush',()=>{
 const items=findImprovements(['Ah','Kh','4c','5d'],['Jh','8s','2d'],[])
 assert.equal(items.find(x=>x.label==='Runner-runner Flush')?.count,44)
 assert.equal(items.find(x=>x.label==='Runner-runner Flush')?.total,990)
})
