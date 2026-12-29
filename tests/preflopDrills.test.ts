import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPreflopDrill,preflopDrills} from '../src/engine/preflopDrills.ts'
import {preflopClasses} from '../src/engine/preflopPolicy.ts'
import {playAction} from '../src/engine/betting.ts'
test('curated drills cover all six classes, all raise tiers, varied positions and depths with only legal choices',()=>{
 const spots=preflopDrills.map(buildPreflopDrill)
 assert.deepEqual(new Set(spots.map(s=>s.holding)),new Set(preflopClasses))
 assert.deepEqual(new Set(spots.map(s=>s.tier)),new Set(['Unraised','Raised','Reraised']))
 assert.ok(new Set(spots.map(s=>s.position)).size>=3)
 assert.ok(new Set(preflopDrills.map(d=>d.stackBB)).size>=3)
 for(const s of spots){
  assert.equal(s.state.actorId,s.scenario.heroId)
  assert.equal(s.scenario.board.filter(Boolean).length,0)
  assert.ok(s.scenario.seats.filter(x=>x.id!==s.scenario.heroId).every(x=>x.cards.every(c=>!c)))
  for(const c of s.choices)assert.doesNotThrow(()=>playAction(s.state,s.scenario.heroId,c.action,c.risk))
  assert.ok(s.reason.length>30&&s.reason.length<250)
  assert.ok(s.choices.includes(s.preferred))
 }
})
test('value raising, pot control, cheap flops and exploitative steals have distinct lessons',()=>{
 const spots=preflopDrills.map(buildPreflopDrill)
 assert.match(spots[0].reason,/for value.*top set.*nut flush/)
 assert.match(spots[2].reason,/keep the pot small.*two low pairs/)
 assert.match(spots[6].reason,/win the pot now/)
 assert.match(spots[8].reason,/bigger sets/)
 assert.match(spots[9].reason,/free/)
})
