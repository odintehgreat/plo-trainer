import { createWeightedCompletionSampler } from './rangeEquity.ts'
import type { EquityResult } from 'pi-poker-eval'
import { deck, type EquityInput } from './scenario.ts'

export function seededRandom(seed: number) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Object.assign(next,{snapshot:()=>state})
}

export function createCompletionSampler(input: EquityInput, seed: number) {
  const blocked = [...input.players.flat(), ...input.board, ...(input.deadCards ?? [])]
  const available = deck.filter(card => !blocked.includes(card))
  if (available.length < input.players.reduce((n, hand) => n + 4 - hand.length, 5 - input.board.length)) throw new Error('Not enough available cards.')
  const random = seededRandom(seed)
  return (): EquityInput => {
    const pool = [...available]
    let cursor = 0
    function draw() {
      const j = cursor + Math.floor(random() * (pool.length - cursor))
      ;[pool[cursor], pool[j]] = [pool[j], pool[cursor]]
      return pool[cursor++]
    }
    return {
      players: input.players.map(hand => [...hand, ...Array.from({ length: 4 - hand.length }, draw)]),
      board: [...input.board, ...Array.from({ length: 5 - input.board.length }, draw)],
    }
  }
}

export function calculatePartialEquity(input: EquityInput, seed: number, showdown: (completed: EquityInput) => EquityResult, trials = 30_000, onProgress?: (fraction: number) => void): EquityResult {
  if (!Number.isInteger(trials) || trials < 1) throw new Error('Invalid trial count.')
  const sample = input.ranges?.some(range=>range!==null) ? createWeightedCompletionSampler(input,seededRandom(seed)) : createCompletionSampler(input, seed)
  const first = showdown(sample())
  const interval = Math.max(1, Math.floor(trials / 100))
  const sums = first.players.map(player => ({ ...player }))
  for (let i = 1; i < trials; i++) {
    if (i % interval === 0) onProgress?.(i / trials)
    const result = showdown(sample())
    result.players.forEach((player, index) => {
      sums[index].win += player.win
      sums[index].tie += player.tie
      sums[index].equity += player.equity
    })
  }
  return { ...first, exact: false, runouts: trials, players: sums.map(player => ({
    ...player, win: player.win / trials, tie: player.tie / trials, equity: player.equity / trials,
  })) }
}
