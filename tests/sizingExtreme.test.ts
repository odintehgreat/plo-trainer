import test from 'node:test'
import assert from 'node:assert/strict'
import {sizingChoices,sizingProbability} from '../src/engine/actionPolicy.ts'
test('extreme sizing weights remain nonnegative and normalized',()=>{const p={aggression:1,fold:0};assert.ok(sizingChoices(1,10,1,p).weights.every(w=>w>=0));assert.ok(Math.abs(Array.from({length:10},(_,i)=>sizingProbability(1,10,i+1,1,p)).reduce((a,b)=>a+b,0)-1)<1e-9)})
