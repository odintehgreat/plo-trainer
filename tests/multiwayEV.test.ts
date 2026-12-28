import test from 'node:test'
import assert from 'node:assert/strict'
import {multiwayEV,aggressionEV} from '../src/engine/aggressionEV.ts'
import {profileFor} from '../src/engine/bots.ts'
test('multiway enumerates independent responses and reduces to heads-up',()=>{
 const one=multiwayEV(100,50,[{fold:.4,matched:50}],[0,.3])
 assert.ok(Math.abs(one.ev-aggressionEV(100,50,50,.3,.4))<1e-9)
 const two=multiwayEV(100,50,[{fold:.5,matched:50},{fold:.5,matched:50}],[0,0,0])
 assert.equal(two.allFold,.25)
 assert.deepEqual(two.counts,[.25,.5,.25])
 assert.equal(two.ev,-12.5)
})
test('seat profiles override only their own defaults',()=>{
 const custom={aggression:.9,fold:.1}
 assert.deepEqual(profileFor('Balanced',{2:custom},2),custom)
 assert.equal(profileFor('Balanced',{2:custom},3).aggression,.2)
})
