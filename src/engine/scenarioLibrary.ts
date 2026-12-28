import { deck, type Scenario } from './scenario.ts'
import { validBlinds,validChips } from './stacks.ts'
import { validRangeRules } from './ranges.ts'
export interface SavedScenario { id: string; name: string; scenario: Scenario; trials: number }
export const LIBRARY_KEY = 'plometry.scenarios.v1'
export function parseLibrary(raw: string | null): SavedScenario[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    return data.filter((entry): entry is SavedScenario => {
      if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || ![5000, 30000, 100000].includes(entry.trials)) return false
      const s = entry.scenario
      if (!s || !Array.isArray(s.seats) || s.seats.length < 2 || s.seats.length > 10 || !Array.isArray(s.board) || s.board.length !== 5) return false
      if (!s.seats.every((seat: Scenario['seats'][number]) => seat && Number.isSafeInteger(seat.id) && Array.isArray(seat.cards) && seat.cards.length === 4 && (seat.range === undefined || validRangeRules(seat.range)))) return false
      if(s.blinds!==undefined&&!validBlinds(s.blinds))return false
      if(!s.seats.every((seat:Scenario['seats'][number])=>seat.stack===undefined||validChips(seat.stack)))return false
      const ids = s.seats.map((seat: Scenario['seats'][number]) => seat.id)
      if (new Set(ids).size !== ids.length || !ids.includes(s.heroId) || !ids.includes(s.dealerId)) return false
      const dead = s.deadCards ?? []
      if (!Array.isArray(dead) || dead.length + 4 * ids.length + 5 > 52 || dead.some(card => !deck.includes(card))) return false
      const cards = [...s.seats.flatMap((seat: Scenario['seats'][number]) => seat.cards), ...s.board, ...dead].filter(card => card !== null)
      return cards.every(card => deck.includes(card)) && new Set(cards).size === cards.length
    })
  } catch { return [] }
}

export function exportLibrary(entries: SavedScenario[]): string {
  return JSON.stringify({ format: 'plometry.scenarios', version: 1, scenarios: entries }, null, 2)
}
export function importLibrary(raw: string, existing: SavedScenario[], makeId: () => string): SavedScenario[] {
  const data = JSON.parse(raw)
  if (!data || data.format !== 'plometry.scenarios' || data.version !== 1 || !Array.isArray(data.scenarios)) throw new Error('Unsupported scenario file.')
  const valid = parseLibrary(JSON.stringify(data.scenarios))
  if (valid.length !== data.scenarios.length || valid.length === 0) throw new Error('File contains invalid or missing scenarios.')
  const ids = new Set(existing.map(entry => entry.id))
  const imported = valid.map(entry => {
    let id = entry.id
    while (ids.has(id)) id = makeId()
    ids.add(id)
    return { ...entry, id }
  })
  return [...existing, ...imported]
}
