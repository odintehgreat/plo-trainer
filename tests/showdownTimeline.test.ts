import test from 'node:test'
import assert from 'node:assert/strict'
import {showdownTimeline} from '../src/engine/showdownTimeline.ts'
test('side pots finish after clockwise reveals and staggered awards',()=>{assert.deepEqual(showdownTimeline(3,2,true),{revealMs:900,awardMs:1000,completeMs:1900});assert.equal(showdownTimeline(3,2,false).completeMs,0)})
