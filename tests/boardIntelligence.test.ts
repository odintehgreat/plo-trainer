import test from 'node:test'
import assert from 'node:assert/strict'
import { boardNuts, boardTexture, opponentNuts, nutStatus } from '../src/engine/boardIntelligence.ts'
import { bestMadeHand } from '../src/engine/madeHand.ts'
test('royal board requires two hole cards and yields queen-high straight flush',()=>{
  const board=['As','Ks','Qs','Js','Ts'] as const
  const nuts=boardNuts([...board])!
  assert.equal(nuts.category,'Straight flush')
  assert.deepEqual(nuts.rank,[8,12])
  assert.ok(nuts.hole.includes('9s')&&nuts.hole.includes('8s'))
})
test('known blockers and fixed opponent cards constrain possible hands',()=>{
  const board=['As','Kd','2s','9c','Th'] as const
  const hero=bestMadeHand(['Ah','Ad','4c','5d'],[...board])!
  const theoretical=boardNuts([...board])!
  const opponent=opponentNuts([...board],['Ks','Kh','6c','3d'],['Ah','Ad','4c','5d'])!
  assert.equal(nutStatus(hero,theoretical,opponent),'Unbeatable with known blockers')
})
test('texture distinguishes paired, monotone and wheel-connected boards',()=>{
  assert.deepEqual(boardTexture(['As','2s','3s']),['Unpaired','Monotone','Straight possible'])
  assert.deepEqual(boardTexture(['As','Ah','7d']),['Paired','Rainbow','No made straight possible'])
})
