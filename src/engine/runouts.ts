import { assignedCards, deck, type Scenario } from './scenario.ts'
import { bestMadeHand, compareRanks } from './madeHand.ts'
import { opponentNuts } from './boardIntelligence.ts'
import type { CardCode } from './cards.ts'
export type Outcome = 'ahead' | 'tied' | 'behind' | 'uncertain'
export interface Runout { card: CardCode; outcome: Outcome; improves: boolean; category: string }
export function analyzeRunouts(scenario: Scenario, selectedId: number): Runout[] {
 const board=scenario.board.filter((c):c is CardCode=>c!==null)
 const hero=scenario.seats.find(s=>s.id===selectedId)?.cards.filter((c):c is CardCode=>c!==null)??[]
 if(![3,4].includes(board.length)||scenario.board.slice(0,board.length).some(c=>c===null))return []
 const current=bestMadeHand(hero,board)
 if(!current)return []
 return deck.filter(c=>!assignedCards(scenario).includes(c)).map(card=>{
   const next=[...board,card], hand=bestMadeHand(hero,next)!
   let outcome:Outcome='ahead'
   for(const opponent of scenario.seats.filter(s=>s.id!==selectedId)){
     const fixed=opponent.cards.filter((c):c is CardCode=>c!==null)
     const blocked=[...(scenario.deadCards??[]),...scenario.seats.filter(s=>s.id!==opponent.id).flatMap(s=>s.cards.filter((c):c is CardCode=>c!==null))]
     const bound=opponentNuts(next,fixed,blocked)
     if(!bound){if(outcome!=='behind')outcome='uncertain';continue}
     const comparison=compareRanks(hand.rank,bound.rank)
     if(fixed.length===4 && comparison<0){outcome='behind';break}
     if(fixed.length<4 && comparison<=0)outcome='uncertain'
     else if(comparison===0 && outcome==='ahead')outcome='tied'
   }
   return {card,outcome,improves:compareRanks(hand.rank,current.rank)>0,category:hand.category}
 })
}
