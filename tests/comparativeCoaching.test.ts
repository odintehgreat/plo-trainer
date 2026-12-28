import test from 'node:test'
import assert from 'node:assert/strict'
import {comparativeCoaching} from '../src/engine/comparativeCoaching.ts'
const row=(action:string,ev:number)=>({action,risk:2,ev,margin:1,effectiveSamples:500})
test('compares with nearest alternative only when separated',()=>{assert.equal(comparativeCoaching([row('call',8),row('raise',3)]),'+5.0 chips vs raise 2');assert.equal(comparativeCoaching([row('call',2),row('raise',1)]),null)})
