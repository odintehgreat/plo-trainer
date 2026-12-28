import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeRunouts } from '../src/engine/runouts.ts'
import type { Scenario } from '../src/engine/scenario.ts'
test('known turn set versus set has one losing river and excludes dead cards',()=>{
 const scenario:Scenario={heroId:1,dealerId:1,seats:[{id:1,cards:['As','Ah','4c','5d']},{id:2,cards:['Ks','Kh','6c','7d']}],board:['Ad','Kd','2s','9c',null]}
 const results=analyzeRunouts(scenario,1)
 assert.equal(results.length,40)
 assert.deepEqual(results.filter(r=>r.outcome==='behind').map(r=>r.card),['Kc'])
 assert.equal(analyzeRunouts({...scenario,deadCards:['Kc']},1).every(r=>r.outcome==='ahead'),true)
})
test('unknown opponent is not assumed to lose to a non-nut hand',()=>{
 const scenario:Scenario={heroId:1,dealerId:1,seats:[{id:1,cards:['As','Ah','4c','5d']},{id:2,cards:[null,null,null,null]}],board:['Ad','Kd','2s','9c',null]}
 assert.equal(analyzeRunouts(scenario,1).find(r=>r.card==='Th')?.outcome,'uncertain')
})
