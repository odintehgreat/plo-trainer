import test from 'node:test'
import assert from 'node:assert/strict'
import { rangeTemplate,rangePositions,rangeActions,templatePosition } from '../src/engine/rangeTemplates.ts'
import { validRangeRules,rangeWeight } from '../src/engine/ranges.ts'
test('every position and action has valid independent editable rules',()=>{
 for(const p of rangePositions)for(const a of rangeActions){
   const rules=rangeTemplate(p,a)
   assert.ok(validRangeRules(rules))
   rules[0].weight=0
   assert.ok(rangeTemplate(p,a)[0].weight>0)
 }
})
test('position mapping and action assumptions differ',()=>{
 assert.equal(templatePosition('UTG+2'),'Early')
 assert.equal(templatePosition('BTN'),'Late')
 assert.equal(templatePosition('BTN/SB'),'Small blind')
 assert.equal(templatePosition('BB'),'Big blind')
 assert.ok(rangeWeight(['2s','5h','8d','Jc'],rangeTemplate('Late','Open'))>rangeWeight(['2s','5h','8d','Jc'],rangeTemplate('Early','Open')))
 assert.notDeepEqual(rangeTemplate('Late','Open'),rangeTemplate('Late','Call'))
 assert.notDeepEqual(rangeTemplate('Late','Call'),rangeTemplate('Late','Raise'))
})
