import {bestMadeHand} from './madeHand.ts'
import type {ManualHand} from './manualHand.ts'
import type {CardCode} from './cards.ts'
export function winningCombination(hand:ManualHand,id:number){
 if(!hand.result||hand.betting.players.filter(p=>!p.folded).length<2||!hand.result.awards.some(a=>a.winners.includes(id)))return null
 const seat=hand.scenario.seats.find(s=>s.id===id)
 if(!seat)return null
 return bestMadeHand(seat.cards.filter((c):c is CardCode=>c!==null),hand.scenario.board.filter((c):c is CardCode=>c!==null))
}
