import test from 'node:test'
import assert from 'node:assert/strict'
import {sizingProbability} from '../src/engine/actionPolicy.ts'
import {wilson} from '../src/engine/calibration.ts'
test('sizing probabilities normalize including coincident buckets',()=>{for(const max of [2,3,20]){let sum=0;for(let n=2;n<=max;n++)sum+=sizingProbability(2,max,n,.7,{aggression:.3,fold:.4});assert.ok(Math.abs(sum-1)<1e-9)}})
test('Wilson intervals include observed rate',()=>{const [lo,hi]=wilson(5,10);assert.ok(lo<.5&&hi>.5)})
