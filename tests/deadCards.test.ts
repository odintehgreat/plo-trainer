import test from 'node:test'
import assert from 'node:assert/strict'
import { presetScenario, setCard, prepareEquity, assignedCards, randomizeHands, dealNextStreet, addSeat } from '../src/engine/scenario.ts'
import { createCompletionSampler } from '../src/engine/partialEquity.ts'

test('dead cards are excluded from manual assignment, random dealing and simulation', () => {
  let spot = setCard(presetScenario(), { type: 'dead', index: 0 }, 'Ac')
  assert.deepEqual(spot.deadCards, ['Ac'])
  assert.equal(setCard(spot, { type: 'hole', seatId: 1, index: 0 }, 'Ac'), spot)
  assert.equal(setCard(spot, { type: 'dead', index: 1 }, 'As'), spot)
  const input = prepareEquity(spot).input!
  const sample = createCompletionSampler(input, 42)
  for (let i = 0; i < 100; i++) {
    const deal = sample()
    assert.ok(![...deal.players.flat(), ...deal.board].includes('Ac'))
  }
  spot = dealNextStreet(randomizeHands(spot))
  assert.equal(assignedCards(spot).filter(card => card === 'Ac').length, 1)
  assert.deepEqual(setCard(spot, { type: 'dead', index: 0 }, null).deadCards, [])
})
test('dead cards cannot exhaust the deck needed by ten players', () => {
  let spot = presetScenario()
  while (spot.seats.length < 10) spot = addSeat(spot)
  spot = { ...spot, deadCards: ['Ac','Ad','2c','3c','4c','5c','6c'] }
  assert.ok(prepareEquity(spot).input)
  assert.equal(setCard(spot, { type: 'dead', index: 7 }, '7c'), spot)
  assert.match(prepareEquity({ ...spot, deadCards: [...spot.deadCards!, '7c'] }).reason ?? '', /enough cards/)
})
