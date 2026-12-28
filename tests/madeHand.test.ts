import test from 'node:test'
import assert from 'node:assert/strict'
import { bestMadeHand, fiveCardRank, compareRanks } from '../src/engine/madeHand.ts'
import { presets } from '../src/engine/presets.ts'
import { prepareEquity } from '../src/engine/scenario.ts'
test('Omaha uses two hole cards even on royal board',()=>{
  const hand=bestMadeHand(['9s','8s','2c','3d'],['As','Ks','Qs','Js','Ts'])!
  assert.equal(hand.category,'Straight flush')
  assert.deepEqual(hand.hole,['9s','8s'])
  assert.deepEqual(hand.board,['Qs','Js','Ts'])
})
test('wheel ranks below six-high straight and full house beats flush',()=>{
  assert.ok(compareRanks(fiveCardRank(['As','2d','3c','4h','5s']),fiveCardRank(['2s','3d','4c','5h','6s']))<0)
  assert.ok(compareRanks(fiveCardRank(['As','Ah','Ad','Ks','Kh']),fiveCardRank(['2s','4s','6s','8s','Ts']))>0)
})
test('unknown hand and preflop have no made hand; all presets are legal',()=>{
  assert.equal(bestMadeHand(['As'],['2s','3s','4s']),null)
  assert.equal(bestMadeHand(['As','Ah','Ad','Ac'],[]),null)
  for(const preset of presets) assert.ok(prepareEquity(preset.create()).input,preset.name)
})
