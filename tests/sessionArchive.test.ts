import test from 'node:test'
import assert from 'node:assert/strict'
import {seededRandom} from '../src/engine/partialEquity.ts'
import {parseSession} from '../src/engine/sessionArchive.ts'
test('random cursor resumes exact stream',()=>{
 const r=seededRandom(42);r();r();const resumed=seededRandom(r.snapshot())
 assert.deepEqual(Array.from({length:20},r),Array.from({length:20},resumed))
})
test('invalid session snapshots are rejected',()=>{
 assert.equal(parseSession('{'),null)
 assert.equal(parseSession('{"version":2}'),null)
})
