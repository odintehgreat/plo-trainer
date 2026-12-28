import test from 'node:test'
import assert from 'node:assert/strict'
import { findDraws } from '../src/engine/draws.ts'
test('nut flush draw has nine completions minus known dead cards',()=>{
 const draws=findDraws(['Ah','Kh','4c','5d'],['Jh','8h','2s'],['Qh'])
 const flush=draws.find(d=>d.kind==='flush')!
 assert.equal(flush.outs.length,8)
 assert.ok(flush.outs.every(card=>card.endsWith('h')&&card!=='Qh'))
 assert.deepEqual(flush.hole,['Ah','Kh'])
})
test('four connected hole ranks create a wrap on a connected flop',()=>{
 const draw=findDraws(['Qs','Jh','Td','8c'],['9h','7h','2s']).find(d=>d.kind==='straight')!
 assert.ok(draw.outs.length>8)
 assert.ok(draw.outs.includes('6s'))
 assert.ok(draw.outs.includes('Js'))
})
test('one suited hole card cannot make flush; river and partial hands have no next-card draws',()=>{
 assert.equal(findDraws(['Ah','Ks','4c','5d'],['Jh','8h','2s']).some(d=>d.kind==='flush'),false)
 assert.deepEqual(findDraws(['Ah'],['Jh','8h','2s']),[])
 assert.deepEqual(findDraws(['Ah','Kh','4c','5d'],['Jh','8h','2s','3d','6c']),[])
})
