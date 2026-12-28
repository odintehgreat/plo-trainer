import test from 'node:test'
import assert from 'node:assert/strict'
import {recommendAction} from '../src/engine/actionRecommendation.ts'
const row=(action:string,ev:number,margin=1,effectiveSamples=500)=>({action,risk:2,ev,margin,effectiveSamples})
test('only highlights clearly separated estimates',()=>{assert.equal(recommendAction([row('call',5),row('raise',1)])?.action,'call');assert.equal(recommendAction([row('call',2),row('raise',1)]),null);assert.equal(recommendAction([row('call',-5),row('raise',-4)])?.action,'fold');assert.equal(recommendAction([row('call',5,1,10)]),null)})
