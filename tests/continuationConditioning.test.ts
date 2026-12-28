import test from 'node:test'
import assert from 'node:assert/strict'
import {continuationEquity} from '../src/engine/continuationPolicy.ts'
test('conditioned continuation is reproducible and bounded',()=>{const run=()=>continuationEquity(['As','Ks','2d','3c'],['Qs','Js','Ts','4h'],1,42,[.3],()=>.5,12,[[{action:'call',board:['Qs','Js','Ts'],context:{check:false,call:2,canAggress:true,aggressive:'raise',pot:10},profile:{aggression:.2,fold:.3}}]]);assert.equal(run(),run());assert.ok(run()>=0&&run()<=1)})
