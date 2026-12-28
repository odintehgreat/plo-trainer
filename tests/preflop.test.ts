import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzePreflop } from '../src/engine/preflop.ts'
test('double suited broadway rundown',()=>{
 const result=analyzePreflop(['As','Ks','Qh','Jh'])!
 assert.equal(result.rundown,true)
 assert.equal(result.suitedness,'Double-suited')
 assert.equal(result.broadwayCards,4)
 assert.equal(result.straightPairs,6)
 assert.deepEqual(result.gaps,[0,0,0])
})
test('paired and wheel-connected hands',()=>{
 assert.equal(analyzePreflop(['As','Ah','Kd','Kc'])?.rankPattern,'Double-paired')
 assert.equal(analyzePreflop(['As','2h','3d','5c'])?.wheelConnected,true)
 assert.equal(analyzePreflop(['As','2h','3d','5c'])?.straightPairs,6)
 assert.equal(analyzePreflop(['As','Ah','Ad','Ac'])?.rankPattern,'Four of a kind in hand')
 assert.equal(analyzePreflop(['As']),null)
})
