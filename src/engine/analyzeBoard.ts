import { boardNuts, boardTexture, nutStatus, opponentNuts } from './boardIntelligence.ts'
import { bestMadeHand, compareRanks } from './madeHand.ts'
import type { CardCode } from './cards.ts'
import type { Scenario } from './scenario.ts'
export function analyzeBoard(scenario: Scenario) {
    const {board,seats}=scenario
    const cards = board.filter((card): card is CardCode => card !== null)
    if (cards.length < 3 || board.slice(0,cards.length).some(card=>card===null)) return null
    const theoretical = boardNuts(cards)
    if (!theoretical) return null
    const bounds = seats.map(opponent => {
      const fixed = opponent.cards.filter((card): card is CardCode => card !== null)
      const blocked = [...(scenario.deadCards ?? []), ...seats.filter(other => other.id !== opponent.id).flatMap(other => other.cards.filter((card): card is CardCode => card !== null))]
      return opponentNuts(cards, fixed, blocked)
    })
    const statuses = seats.map(seat => {
      const hole = seat.cards.filter((card): card is CardCode => card !== null)
      const hand = bestMadeHand(hole,cards)
      if (!hand) return null
      // Compare against each actual opponent's strongest possible completion, respecting their known cards.
      // For a conservative blocker-aware bound, exclude all known cards outside that opponent's hand.
      let strongest: ReturnType<typeof boardNuts> = null
      for (let i=0;i<seats.length;i++) {
        if(seats[i].id===seat.id) continue
        const possible=bounds[i]
        if(possible && (!strongest || compareRanks(possible.rank,strongest.rank)>0)) strongest=possible
      }
      return nutStatus(hand,theoretical,strongest)
    })
    return { theoretical, statuses, texture: boardTexture(cards) }
}
