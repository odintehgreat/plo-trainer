import test from 'node:test'
import assert from 'node:assert/strict'
import { findDraws } from '../src/engine/draws.ts'
test('ace-high flush draw distinguishes paired-board completion from board nuts',()=>{
 const draw=findDraws(['Ah','Kh','4c','5d'],['Jh','8h','2s'],['Qh']).find(d=>d.kind==='flush')!
 assert.equal(draw.availableCount,44)
 assert.equal(draw.outs.length,8)
 assert.ok(draw.outs.includes('2h'))
 assert.ok(!draw.nutOuts.includes('2h'))
 assert.ok(draw.nutOuts.includes('3h'))
 assert.ok(!draw.nutOuts.includes('Qh'))
})
test('lower flush draw cannot make theoretical board nuts on an ordinary unpaired completion',()=>{
 const draw=findDraws(['9h','6h','4c','5d'],['Jh','8h','2s']).find(d=>d.kind==='flush')!
 assert.ok(draw.outs.includes('3h'))
 assert.ok(!draw.nutOuts.includes('3h'))
 assert.equal(draw.availableCount,45)
})
