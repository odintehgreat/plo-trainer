import {position,type Scenario} from './scenario.ts'
import {DEFAULT_BLINDS,stackFor,validChips} from './stacks.ts'
export const streets=['Preflop','Flop','Turn','River'] as const
export type Street=typeof streets[number]
export interface Contribution {id:number;starting:number;remaining:number;street:number;total:number}
export interface BettingState {street:Street;players:Contribution[]}
export function startBetting(scenario:Scenario):BettingState{
 const blinds=scenario.blinds??DEFAULT_BLINDS
 return {street:'Preflop',players:scenario.seats.map(seat=>{
 const starting=stackFor(scenario,seat.id),pos=position(scenario,seat.id)
 const posted=Math.min(starting,pos==='BB'?blinds.big:pos==='SB'||pos==='BTN/SB'?blinds.small:0)
 return {id:seat.id,starting,remaining:starting-posted,street:posted,total:posted}
 })}
}
export function pot(state:BettingState){return state.players.reduce((sum,p)=>sum+p.total,0)}
export function contribute(state:BettingState,id:number,amount:number):BettingState{
 const player=state.players.find(p=>p.id===id)
 if(!player||!validChips(amount)||amount>player.remaining)throw Error('Invalid contribution')
 return {...state,players:state.players.map(p=>p.id===id?{...p,remaining:p.remaining-amount,street:p.street+amount,total:p.total+amount}:p)}
}
export function nextStreet(state:BettingState):BettingState{
 const index=streets.indexOf(state.street)
 if(index===3)return state
 return {street:streets[index+1],players:state.players.map(p=>({...p,street:0}))}
}
