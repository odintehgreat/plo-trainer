import test from 'node:test'
import assert from 'node:assert/strict'
import {adaptiveDrill} from '../src/engine/adaptiveDrill.ts'
import {beginHand} from '../src/engine/manualHand.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
test('fresh drill is reproducible and reaches a legal hero decision',()=>{const hand=beginHand(presetScenario(),seededRandom(17));const source={hand,history:[],chosen:{id:1,action:'call' as const,amount:1,street:'Preflop'},style:'Balanced' as const,overrides:{}};const drill=adaptiveDrill(source,42);assert.ok(drill);assert.equal(drill.hand.betting.actorId,1);assert.equal(drill.hand.betting.street,'Preflop');assert.deepEqual(drill,adaptiveDrill(source,42))})
