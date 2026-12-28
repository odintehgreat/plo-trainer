import { CARD_RANKS, CARD_SUITS, type CardCode } from './cards.ts'

import type { RangeRule } from './ranges.ts'

export type CardSlot = CardCode | null
export interface Seat {
  id: number
  cards: CardSlot[]
  range?: RangeRule[]
  stack?: number
}
export interface Scenario {
  seats: Seat[]
  blinds?: {small:number;big:number}
  heroId: number
  dealerId: number
  deadCards?: CardCode[]
  board: CardSlot[]
}
export type CardTarget = { type: 'hole'; seatId: number; index: number } | { type: 'board'; index: number } | { type: 'dead'; index: number }
export interface EquityInput {
  ranges?: (RangeRule[] | null)[]
  deadCards?: CardCode[]
  players: CardCode[][]
  board: CardCode[]
}
export type EquityPreparation = { input: EquityInput; reason?: never } | { input?: never; reason: string }

export const MIN_SEATS = 2
export const MAX_SEATS = 10
export const deck = CARD_RANKS.flatMap(rank => CARD_SUITS.map(suit => `${rank}${suit}` as CardCode))
const empty = (n: number): CardSlot[] => Array(n).fill(null)
const known = (cards: CardSlot[]): CardCode[] => cards.filter((card): card is CardCode => card !== null)

export function presetScenario(): Scenario {
  return {
    seats: [{ id: 1, cards: ['As', 'Ah', 'Jd', 'Th'] }, { id: 2, cards: ['9s', '9c', 'Ks', 'Kc'] }],
    heroId: 1,
    dealerId: 1,
    board: ['9h', '8h', '2d', null, null],
  }
}

export function assignedCards(scenario: Pick<Scenario, 'seats' | 'board' | 'deadCards'>): CardCode[] {
  return known([...scenario.seats.flatMap(seat => seat.cards), ...scenario.board, ...(scenario.deadCards ?? [])])
}

export function seatName(scenario: Scenario, id: number): string {
  if (id === scenario.heroId) return 'Hero'
  if (scenario.seats.length === 2) return 'Villain'
  return `Player ${scenario.seats.findIndex(seat => seat.id === id) + 1}`
}

const earlyPositions: Record<number, string[]> = {
  3: [], 4: ['UTG'], 5: ['UTG', 'CO'], 6: ['UTG', 'HJ', 'CO'],
  7: ['UTG', 'LJ', 'HJ', 'CO'], 8: ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO'],
  9: ['UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO'],
  10: ['UTG', 'UTG+1', 'UTG+2', 'MP', 'LJ', 'HJ', 'CO'],
}
export function position(scenario: Scenario, id: number): string {
  const n = scenario.seats.length
  const offset = (scenario.seats.findIndex(seat => seat.id === id) -
    scenario.seats.findIndex(seat => seat.id === scenario.dealerId) + n) % n
  return (n === 2 ? ['BTN/SB', 'BB'] : ['BTN', 'SB', 'BB', ...earlyPositions[n]])[offset]
}

export function addSeat(scenario: Scenario): Scenario {
  if (scenario.seats.length >= MAX_SEATS || (scenario.seats.length + 1) * 4 + 5 + (scenario.deadCards?.length ?? 0) > 52) return scenario
  const id = Math.max(...scenario.seats.map(seat => seat.id)) + 1
  return { ...scenario, seats: [...scenario.seats, { id, cards: empty(4) }] }
}

export function removeSeat(scenario: Scenario, id: number): Scenario {
  if (scenario.seats.length <= MIN_SEATS || !scenario.seats.some(seat => seat.id === id)) return scenario
  const seats = scenario.seats.filter(seat => seat.id !== id)
  return {
    ...scenario, seats,
    heroId: scenario.heroId === id ? seats[0].id : scenario.heroId,
    dealerId: scenario.dealerId === id ? seats[0].id : scenario.dealerId,
  }
}

export function moveSeat(scenario: Scenario, id: number, direction: -1 | 1): Scenario {
  const index = scenario.seats.findIndex(seat => seat.id === id)
  const next = index + direction
  if (index < 0 || next < 0 || next >= scenario.seats.length) return scenario
  const seats = [...scenario.seats]
  ;[seats[index], seats[next]] = [seats[next], seats[index]]
  return { ...scenario, seats }
}

export function targetCard(scenario: Scenario, target: CardTarget): CardSlot | undefined {
  if (target.type === 'dead') return (scenario.deadCards ?? [])[target.index] ?? (target.index === (scenario.deadCards?.length ?? 0) ? null : undefined)
  return target.type === 'board' ? scenario.board[target.index] :
    scenario.seats.find(seat => seat.id === target.seatId)?.cards[target.index]
}

export function setCard(scenario: Scenario, target: CardTarget, card: CardSlot): Scenario {
  const old = targetCard(scenario, target)
  if (old === undefined || old === card || (card !== null && assignedCards(scenario).includes(card))) return scenario
  if (target.type === 'dead') {
    const deadCards = [...(scenario.deadCards ?? [])]
    if (card === null) deadCards.splice(target.index, 1)
    else {
      if (target.index === deadCards.length && deadCards.length >= 47 - 4 * scenario.seats.length) return scenario
      deadCards[target.index] = card
    }
    return { ...scenario, deadCards }
  }
  if (target.type === 'board') {
    return { ...scenario, board: scenario.board.map((c, i) => i === target.index ? card : c) }
  }
  return { ...scenario, seats: scenario.seats.map(seat => seat.id === target.seatId ?
    { ...seat, cards: seat.cards.map((c, i) => i === target.index ? card : c) } : seat) }
}

export function clearCards(scenario: Scenario): Scenario {
  return { ...scenario, seats: scenario.seats.map(seat => ({ ...seat, cards: empty(4) })), board: empty(5), deadCards: [] }
}

export function clearHand(scenario: Scenario, id: number): Scenario {
  return { ...scenario, seats: scenario.seats.map(seat => seat.id === id ? { ...seat, cards: empty(4), range: undefined } : seat) }
}

function shuffledAvailable(blocked: CardCode[], random = Math.random): CardCode[] {
  const available = deck.filter(card => !blocked.includes(card))
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[available[i], available[j]] = [available[j], available[i]]
  }
  return available
}

export function randomizeHands(scenario: Scenario, id?: number, random = Math.random): Scenario {
  const blocked = known([...scenario.board, ...(scenario.deadCards ?? []), ...scenario.seats.filter(seat => id !== undefined && seat.id !== id).flatMap(seat => seat.cards)])
  const available = shuffledAvailable(blocked, random)
  return { ...scenario, seats: scenario.seats.map(seat => id === undefined || seat.id === id ?
    { ...seat, cards: available.splice(0, 4) } : seat) }
}

export function dealNextStreet(scenario: Scenario, random = Math.random): Scenario {
  const count = known(scenario.board).length
  if (count === 5) return scenario
  const lastKnown = scenario.board.findLastIndex(card => card !== null) + 1
  const nextLength = Math.max(count < 3 ? 3 : count + 1, lastKnown)
  const available = shuffledAvailable(assignedCards(scenario), random)
  // Fill the first empty slots up to a legal street; preserve existing selections.
  const board = [...scenario.board]
  for (let i = 0; i < nextLength; i++) {
    if (board[i] === null) board[i] = available.shift()!
  }
  return { ...scenario, board }
}

export function prepareEquity(scenario: Pick<Scenario, 'seats' | 'board' | 'deadCards'>): EquityPreparation {
  const cards = assignedCards(scenario)
  if (scenario.seats.length < MIN_SEATS || scenario.seats.length > MAX_SEATS ||
      cards.some(card => !deck.includes(card)) || new Set(cards).size !== cards.length) return { reason: 'Invalid card or seat assignment.' }
  if ((scenario.deadCards?.length ?? 0) + 4 * scenario.seats.length + 5 > 52) return { reason: 'Not enough cards remain to complete every hand and board.' }
  const board = known(scenario.board)
  if (![0, 3, 4, 5].includes(board.length) || scenario.board.slice(0, board.length).some(card => card === null)) {
    return { reason: 'Complete the board in street order (flop, turn, river).' }
  }
  const players = scenario.seats.map(seat => known(seat.cards))
  if (players.some(hand => hand.length > 4)) {
    return { reason: 'A PLO hand cannot contain more than four cards.' }
  }
  const ranges = scenario.seats.map(seat => seat.range ?? null)
  return { input: { players, board, ...(ranges.some(range=>range!==null)?{ranges}:{}), ...(scenario.deadCards?.length ? { deadCards: scenario.deadCards } : {}) } }
}
