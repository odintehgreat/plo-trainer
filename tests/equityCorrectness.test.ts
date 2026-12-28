import test from 'node:test'
import assert from 'node:assert/strict'
import { equity } from 'pi-poker-eval'
import { calculatePartialEquity } from '../src/engine/partialEquity.ts'
import { deck, type EquityInput } from '../src/engine/scenario.ts'
const calculate = (input: EquityInput) => equity({ variant: 'PLO', players: input.players, board: input.board, method: { type: 'auto', maxExact: 20000, trials: 1, seed: 42 } })
test('board royal flush cannot be played without two hole cards', () => {
  const result = calculate({ players: [['9s','8s','2c','3d'], ['Ah','Ad','4c','5d']], board: ['As','Ks','Qs','Js','Ts'] })
  assert.equal(result.players[0].equity, 1)
  assert.equal(result.players[1].equity, 0)
})
test('three-way broadway tie divides equity into thirds', () => {
  const result = calculate({ players: [['As','Ks','3h','4h'], ['Ah','Kh','3d','4d'], ['Ad','Kd','5h','6h']], board: ['Qc','Jd','Th','2s','7c'] })
  for (const player of result.players) {
    assert.equal(player.win, 0)
    assert.equal(player.tie, 1)
    assert.ok(Math.abs(player.equity - 1/3) < 1e-9)
  }
})
test('turn set versus lower set: exactly one winning river out', () => {
  const input: EquityInput = { players: [['As','Ah','4c','5d'], ['Ks','Kh','6c','7d']], board: ['Ad','Kd','2s','9c'] }
  const result = calculate(input)
  assert.equal(result.runouts, 40)
  assert.ok(Math.abs(result.players[1].equity - 1/40) < 1e-9)
  assert.ok(Math.abs(result.players[0].equity - 39/40) < 1e-9)
})
test('dead-card removal eliminates the only winning river out', () => {
  const input: EquityInput = { players: [['As','Ah','4c','5d'], ['Ks','Kh','6c','7d']], board: ['Ad','Kd','2s','9c'], deadCards: ['Kc'] }
  const result = calculatePartialEquity(input, 42, calculate, 300)
  assert.equal(result.players[0].equity, 1)
  assert.equal(result.players[1].equity, 0)
})
test('partial river simulation agrees with enumerated one-card completions', () => {
  const input: EquityInput = { players: [['Ah','Ad','4c','5d'], ['Ks','Kh','6c']], board: ['As','Kd','2s','9s','7h'] }
  const available = deck.filter(card => ![...input.players.flat(), ...input.board].includes(card))
  const expected = available.reduce((sum, card) => sum + calculate({ players: [input.players[0], [...input.players[1], card]], board: input.board }).players[1].equity, 0) / available.length
  const result = calculatePartialEquity(input, 42, calculate, 5000)
  assert.ok(Math.abs(result.players[1].equity - expected) < 0.03)
})
