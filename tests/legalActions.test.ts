import test from 'node:test'
import assert from 'node:assert/strict'
import {startBetting,legalActions,applyAction,pot,nextStreet} from '../src/engine/betting.ts'
import {presetScenario} from '../src/engine/scenario.ts'
test('heads-up pot-limit opening raise adds five chips',()=>{
 const state=startBetting(presetScenario())
 const legal=legalActions(state,1)!
 assert.equal(legal.min,3)
 assert.equal(legal.max,5)
 assert.throws(()=>applyAction(state,1,'raise',6))
 const next=applyAction(state,1,'raise',5)
 assert.equal(next.currentBet,6)
 assert.equal(pot(next),8)
 assert.equal(legalActions(next,2)?.toCall,4)
})
test('check call fold and street reset',()=>{
 let state=startBetting(presetScenario())
 assert.throws(()=>applyAction(state,1,'check'))
 state=applyAction(state,1,'call')
 state=applyAction(state,2,'check')
 state=nextStreet(state)
 assert.equal(legalActions(state,1)?.max,4)
 state=applyAction(state,1,'bet',4)
 state=applyAction(state,2,'fold')
 assert.equal(legalActions(state,1),null)
 assert.ok(state.players.every(p=>p.remaining+p.total===p.starting))
})
