import test from 'node:test'
import assert from 'node:assert/strict'
import {responseBatch,adaptiveResponseBatch} from '../src/engine/samplingPolicy.ts'
test('weak evidence uses independent samples; dense multiway lines use batches',()=>{assert.equal(responseBatch(2,10),1);assert.equal(responseBatch(6,5),1);assert.equal(responseBatch(10,18),4)})

test('adaptive batches respond to prior effective sample efficiency',()=>{assert.equal(adaptiveResponseBatch(1,32,1,true),1);assert.equal(adaptiveResponseBatch(1,64,10,true),4);assert.equal(adaptiveResponseBatch(4,64,63,false),1)})
