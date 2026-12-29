import test from 'node:test'
import assert from 'node:assert/strict'
import {presetScenario} from '../src/engine/scenario.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV,selectedResponse} from '../src/engine/responseEV.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
import {runBots} from '../src/engine/bots.ts'
test('response model is repeatable and probabilities normalize',()=>{
 const hand=beginHand(presetScenario(),seededRandom(17)),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,evidence,'Balanced',{},100,5)
 assert.ok(rows.length>0)
 assert.deepEqual(rows,responseEV(view,hand.betting,evidence,'Balanced',{},100,5))
 for(const row of rows){assert.ok(Number.isFinite(row.ev));for(const pair of row.paired){const other=rows.find(r=>r.action===pair.action&&r.risk===pair.risk);assert.ok(pair.margin>=0);assert.ok(Math.abs(pair.gap-(row.ev-(other?.ev??0)))<1e-8)}assert.ok(Math.abs(row.ev-row.branchEV.uncontested-row.branchEV.contested-row.branchEV.aggression-row.futureDelta)<1e-8);for(const r of row.responses)if(r.reached){assert.ok(Math.abs(r.fold+r.call+r.check+r.raise-1)<1e-9);assert.ok(r.effectiveSamples<=row.proposals+1e-8)}}
})
test('seed reproduces deal and bot continuation',()=>{
 const play=()=>{const random=seededRandom(123),hand=beginHand(presetScenario(),random);return runBots(actHand(hand,1,'call',0,random),'Balanced',random)}
 assert.deepEqual(play(),play())
})

test('response selection follows the exact wager and distinguishes checks from calls',()=>{
 const hand=beginHand(presetScenario(),seededRandom(17)),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const rows=responseEV(view,hand.betting,evidence,'Balanced',{},64,42,4,false)
 const call=rows.find(r=>r.action==='call')!
 const opponent=call.responses[0]
 assert.equal(opponent.call,0)
 assert.equal(opponent.fold,0)
 assert.ok(opponent.check>0)
 assert.ok(Math.abs(opponent.check+opponent.raise-1)<1e-9)
 assert.equal(selectedResponse(rows,4)?.risk,4)
 assert.equal(selectedResponse(rows,999),undefined)
 assert.equal(selectedResponse([call],999),call)
})
