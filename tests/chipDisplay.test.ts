import {test} from 'node:test'
import assert from 'node:assert/strict'
import {displayChips,stackPotRatios} from '../src/engine/chipDisplay.ts'
import {cappedRiver} from './fixtures/cappedCall.ts'
test('chip display converts presentation only, preserves tiny positive values',()=>{
 assert.equal(displayChips(5,2,'chips'),'5')
 assert.equal(displayChips(5,2,'bb'),'2.5 BB')
 assert.equal(displayChips(-40,2,'bb'),'-20 BB')
 assert.notEqual(displayChips(1,1000,'bb'),'0 BB')
})
test('effective SPR is per opponent and excludes folded/all-in opponents',()=>{
 const {betting}=cappedRiver()
 const before=JSON.stringify(betting),rows=stackPotRatios(betting,1)
 assert.deepEqual(rows,[{id:2,effective:5,spr:5/70},{id:3,effective:5,spr:5/70}])
 assert.equal(JSON.stringify(betting),before)
 const changed={...betting,players:betting.players.map(p=>p.id===2?{...p,folded:true}:p.id===3?{...p,remaining:0}:p)}
 assert.deepEqual(stackPotRatios(changed,1),[])
})
