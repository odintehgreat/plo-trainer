import assert from 'node:assert/strict'
import {test} from 'node:test'
import {wagerChipCount} from '../src/components/wagerChips.ts'

test('wager markers scale by big blinds and remain bounded',()=>{
 assert.equal(wagerChipCount(0,2),0)
 assert.equal(wagerChipCount(1,2),1)
 assert.ok(wagerChipCount(20,2)>wagerChipCount(2,2))
 assert.ok(wagerChipCount(100,2)>wagerChipCount(20,2))
 assert.equal(wagerChipCount(1000,2),12)
 assert.equal(wagerChipCount(20,2),wagerChipCount(200,20))
 assert.equal(wagerChipCount(-1,2),0)
})
