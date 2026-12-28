import test from 'node:test'
import assert from 'node:assert/strict'
import { equity } from 'pi-poker-eval'
import { createCompletionSampler, calculatePartialEquity } from '../src/engine/partialEquity.ts'
import type { EquityInput } from '../src/engine/scenario.ts'

const input: EquityInput = { players: [['As'], ['Kh', 'Kd'], ['Qc', 'Jc', 'Tc'], [], ['2s', '3s', '4s', '5s']], board: ['9h', '8h', '7d'] }
test('mixed partial hands preserve every known card and never duplicate', () => {
  const sample = createCompletionSampler(input, 42)
  const repeat = createCompletionSampler(input, 42)
  for (let i = 0; i < 100; i++) {
    const deal = sample()
    assert.deepEqual(deal, repeat())
    assert.equal(new Set([...deal.players.flat(), ...deal.board]).size, 25)
    assert.equal(deal.board.length, 5)
    assert.deepEqual(deal.board.slice(0, 3), input.board)
    deal.players.forEach((hand, j) => {
      assert.equal(hand.length, 4)
      assert.deepEqual(hand.slice(0, input.players[j].length), input.players[j])
    })
  }
})
test('partial river equity agrees with exhaustive one-card reference', () => {
  const spot: EquityInput = { players: [['As', 'Ks', '3h', '4h'], ['Ah', 'Kh', '3d']], board: ['Qc', 'Jd', 'Th', '2s', '7c'] }
  const result = calculatePartialEquity(spot, 123, completed => equity({ variant: 'PLO', ...completed, method: { type: 'auto', maxExact: 20_000, trials: 1, seed: 123 } }), 100)
  assert.equal(result.exact, false)
  assert.equal(result.runouts, 100)
  for (const player of result.players) {
    assert.equal(player.equity, 0.5)
    assert.equal(player.tie, 1)
    assert.equal(player.win, 0)
  }
})
