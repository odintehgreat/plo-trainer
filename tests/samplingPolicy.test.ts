import test from 'node:test'
import assert from 'node:assert/strict'
import {responseBatch} from '../src/engine/samplingPolicy.ts'
test('weak evidence uses independent samples; dense multiway lines use batches',()=>{assert.equal(responseBatch(2,10),1);assert.equal(responseBatch(6,5),1);assert.equal(responseBatch(10,18),4)})
