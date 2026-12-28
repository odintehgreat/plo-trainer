import {returnUncalled,type BettingState} from './betting.ts'
import {bestMadeHand,compareRanks} from './madeHand.ts'
import {assignedCards,deck,type Scenario} from './scenario.ts'
import type {CardCode} from './cards.ts'
export interface SidePot {amount:number;eligible:number[]}
export function sidePots(state:BettingState):SidePot[]{
 const levels=[...new Set(state.players.map(p=>p.total).filter(n=>n>0))].sort((a,b)=>a-b)
 let previous=0
 const pots:SidePot[]=[]
 for(const level of levels){
 const contributors=state.players.filter(p=>p.total>=level)
 const amount=(level-previous)*contributors.length
 previous=level
 const eligible=contributors.filter(p=>!p.folded).map(p=>p.id)
 // Folded contribution levels do not establish separate pots if eligibility is unchanged.
 const prior=pots.at(-1)
 if(prior&&prior.eligible.length===eligible.length&&prior.eligible.every((id,i)=>id===eligible[i]))prior.amount+=amount
 else pots.push({amount,eligible})
 }
 return pots
}
export function settleHand(input:BettingState,scenario:Scenario){
 if(input.actorId!==null)throw Error('Betting is still active')
 const state=returnUncalled(input)
 const live=state.players.filter(p=>!p.folded)
 if(!live.length)throw Error('No eligible players')
 if(live.length>1&&state.street!=='River')throw Error('Showdown requires the river')
 const ranks=new Map<number,number[]>()
 if(live.length>1){
 const cards=assignedCards(scenario)
 if(cards.some(c=>!deck.includes(c))||new Set(cards).size!==cards.length)throw Error('Invalid or duplicate cards')
 const board=scenario.board.filter((c):c is CardCode=>c!==null)
 if(board.length!==5)throw Error('Complete the river board')
 for(const p of live){
 const hand=scenario.seats.find(s=>s.id===p.id)?.cards.filter((c):c is CardCode=>c!==null)??[]
 const made=bestMadeHand(hand,board)
 if(!made)throw Error('Complete all eligible hands')
 ranks.set(p.id,made.rank)
 }
 }
 const dealer=state.players.findIndex(p=>p.id===state.dealerId)
 const order=state.players.map((_,i)=>state.players[(dealer+1+i)%state.players.length].id)
 const payouts=new Map(state.players.map(p=>[p.id,0]))
 const pots=live.length===1?[{amount:state.players.reduce((sum,p)=>sum+p.total,0),eligible:[live[0].id]}]:sidePots(state)
 const awards=pots.map(p=>{
 if(!p.eligible.length)throw Error('Pot has no eligible player')
 const winners=p.eligible.filter(id=>p.eligible.every(other=>id===other||compareRanks(ranks.get(id)!,ranks.get(other)!)>=0)).sort((a,b)=>order.indexOf(a)-order.indexOf(b))
 const share=Math.floor(p.amount/winners.length),odd=p.amount%winners.length
 winners.forEach((id,i)=>payouts.set(id,payouts.get(id)!+share+(i<odd?1:0)))
 return {...p,winners}
 })
 return {awards,players:state.players.map(p=>({id:p.id,payout:payouts.get(p.id)!,stack:p.remaining+payouts.get(p.id)!}))}
}
