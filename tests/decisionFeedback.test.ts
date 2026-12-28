import test from 'node:test'
import assert from 'node:assert/strict'
import {decisionFeedback} from '../src/engine/decisionFeedback.ts'
test('records separated modeled gap only for evaluated decisions',()=>{const rows=[{action:'call',risk:2,ev:8,margin:1,effectiveSamples:500},{action:'raise',risk:6,ev:3,margin:1,effectiveSamples:500}];assert.equal(decisionFeedback(rows,'raise',6)?.gap,5);assert.equal(decisionFeedback(rows,'raise',7),null)})
