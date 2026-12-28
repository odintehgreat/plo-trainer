import test from 'node:test'
import assert from 'node:assert/strict'
import {aggressionEV,bluffThreshold} from '../src/engine/aggressionEV.ts'
import {inferredRange} from '../src/engine/inference.ts'
import {validRangeRules} from '../src/engine/ranges.ts'
test('pot-sized pure bluff breaks even at half folds',()=>{
 assert.equal(bluffThreshold(100,100),0.5)
 assert.equal(aggressionEV(100,100,100,0,0.5),0)
 assert.equal(aggressionEV(100,100,100,0.5,0),50)
})
test('public aggression and size increase illustrative premium weights',()=>{
 const small=inferredRange('Balanced',[{id:2,action:'bet',amount:10,potBefore:100,street:'Flop'}])
 const large=inferredRange('Balanced',[{id:2,action:'bet',amount:100,potBefore:100,street:'Flop'}])
 assert.ok(validRangeRules(large))
 assert.ok(large[1].weight>small[1].weight)
})
