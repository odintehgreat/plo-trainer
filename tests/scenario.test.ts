import test from 'node:test'
import assert from 'node:assert/strict'
import { equity } from 'pi-poker-eval'
import { addSeat, assignedCards, clearCards, clearHand, dealNextStreet, deck, moveSeat, position, prepareEquity, presetScenario, randomizeHands, removeSeat, setCard, type Scenario } from '../src/engine/scenario.ts'

function tenSeats() {
  let scenario = presetScenario()
  for (let i = 0; i < 12; i++) scenario = addSeat(scenario)
  return scenario
}
function calculate(scenario: Scenario) {
  const prepared = prepareEquity(scenario)
  assert.ok(prepared.input, prepared.reason)
  return equity({ variant: 'PLO', ...prepared.input, method: { type: 'auto', maxExact: 20_000, trials: 30_000, seed: 123 } })
}
function assertShares(result: ReturnType<typeof calculate>, n: number) {
  assert.equal(result.players.length, n)
  assert.ok(Math.abs(result.players.reduce((sum, player) => sum + player.equity, 0) - 1) < 1e-9)
}

test('seat bounds and unique identities', () => {
  let scenario = tenSeats()
  assert.equal(scenario.seats.length, 10)
  assert.equal(new Set(scenario.seats.map(seat => seat.id)).size, 10)
  assert.equal(addSeat(scenario), scenario)
  while (scenario.seats.length > 2) scenario = removeSeat(scenario, scenario.seats[0].id)
  assert.equal(removeSeat(scenario, scenario.seats[0].id), scenario)
  assert.ok(scenario.seats.some(seat => seat.id === scenario.heroId))
  assert.ok(scenario.seats.some(seat => seat.id === scenario.dealerId))
})

test('dealer-relative positions and moving seats preserve hand identity', () => {
  const scenario = tenSeats()
  assert.equal(position(scenario, 1), 'BTN')
  assert.equal(position(scenario, 2), 'SB')
  assert.equal(position(scenario, 10), 'CO')
  assert.equal(new Set(scenario.seats.map(seat => position(scenario, seat.id))).size, 10)
  const moved = moveSeat(scenario, 1, 1)
  assert.equal(moved.seats[1], scenario.seats[0])
  assert.equal(position(moved, 1), 'BTN')
  assert.equal(position(presetScenario(), 1), 'BTN/SB')
})

test('duplicate card rejection and card clearing', () => {
  const scenario = presetScenario()
  const target = { type: 'hole', seatId: 2, index: 0 } as const
  assert.equal(setCard(scenario, target, 'As'), scenario)
  const cleared = setCard(scenario, target, null)
  assert.equal(cleared.seats[1].cards[0], null)
  assert.deepEqual(prepareEquity(cleared).input?.players[1], ['9c', 'Ks', 'Kc'])
  const random = clearHand(cleared, 2)
  assert.deepEqual(prepareEquity(random).input?.players[1], [])
})

test('randomizing ten hands and all streets never duplicates a card', () => {
  let scenario = clearCards(tenSeats())
  scenario = randomizeHands(scenario, undefined, () => 0.3)
  for (let i = 0; i < 3; i++) scenario = dealNextStreet(scenario, () => 0.7)
  assert.equal(assignedCards(scenario).length, 45)
  assert.equal(new Set(assignedCards(scenario)).size, 45)
  assert.ok(assignedCards(scenario).every(card => deck.includes(card)))
  const otherCards = scenario.seats.slice(1).map(seat => seat.cards)
  const randomized = randomizeHands(scenario, scenario.seats[0].id)
  assert.deepEqual(randomized.seats.slice(1).map(seat => seat.cards), otherCards)
  assert.equal(new Set(assignedCards(randomized)).size, 45)
})

test('board gaps and incomplete flop are not evaluated', () => {
  let scenario = clearCards(presetScenario())
  scenario = setCard(scenario, { type: 'board', index: 4 }, 'As')
  assert.match(prepareEquity(scenario).reason ?? '', /street order/)
  scenario = dealNextStreet(scenario)
  assert.equal(scenario.board[4], 'As')
  assert.equal(scenario.board.filter(Boolean).length, 5)
  assert.ok(prepareEquity(scenario).input)
})

test('known heads-up flop enumerates 820 runouts', () => {
  const result = calculate(presetScenario())
  assert.equal(result.exact, true)
  assert.equal(result.runouts, 820)
  assertShares(result, 2)
})

test('ten known hands on a flop enumerate 36 runouts', () => {
  const result = calculate(randomizeHands(tenSeats(), undefined, () => 0.6))
  assert.equal(result.exact, true)
  assert.equal(result.runouts, 36)
  assertShares(result, 10)
})

test('ten seats with unknown hands return simulation and total equity one', () => {
  const result = calculate(tenSeats())
  assert.equal(result.exact, false)
  assert.equal(result.runouts, 30_000)
  assertShares(result, 10)
})

test('river split pot gives identical half-equity, not a full win for either', () => {
  const scenario: Scenario = {
    seats: [{ id: 1, cards: ['As', 'Ks', '3h', '4h'] }, { id: 2, cards: ['Ah', 'Kh', '3d', '4d'] }],
    board: ['Qc', 'Jd', 'Th', '2s', '7c'], heroId: 1, dealerId: 1,
  }
  const result = calculate(scenario)
  assert.equal(result.runouts, 1)
  for (const player of result.players) {
    assert.equal(player.win, 0)
    assert.equal(player.tie, 1)
    assert.equal(player.equity, 0.5)
  }
})
