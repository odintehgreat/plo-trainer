import test from 'node:test'
import assert from 'node:assert/strict'
import {continuationEquity} from '../src/engine/continuationPolicy.ts'
test('public equity is seeded and royal flush cannot lose',()=>{const run=()=>continuationEquity(['As','Ks','2d','3c'],['Qs','Js','Ts','4h','5h'],2,42,[.3,.5],()=>.5,8);assert.equal(run(),1);assert.equal(run(),run())})
