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

test('auto-deal preference is optional for old saves and round-trips with new ones',()=>{
 const raw={version:1,hand:{scenario:{seats:[{}]},betting:{players:[{}]}},cursor:1,history:[],checkpoints:[],archive:[]}
 assert.equal(parseSession(JSON.stringify(raw))?.autoDeal,undefined)
 assert.equal(parseSession(JSON.stringify({...raw,autoDeal:true}))?.autoDeal,true)
})
