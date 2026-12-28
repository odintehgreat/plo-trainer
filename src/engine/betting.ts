import {position,type Scenario} from './scenario.ts'
import {DEFAULT_BLINDS,stackFor,validChips} from './stacks.ts'
export const streets=['Preflop','Flop','Turn','River'] as const
export type Street=typeof streets[number]
export interface Contribution {id:number;starting:number;remaining:number;street:number;total:number;folded?:boolean;actedAt?:number}
export interface BettingState {street:Street;players:Contribution[];bigBlind:number;currentBet:number;lastRaise:number}
export function startBetting(scenario:Scenario):BettingState{
 const blinds=scenario.blinds??DEFAULT_BLINDS
 return {street:'Preflop',bigBlind:blinds.big,currentBet:blinds.big,lastRaise:blinds.big,players:scenario.seats.map(seat=>{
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
 return {...state,street:streets[index+1],currentBet:0,lastRaise:state.bigBlind,players:state.players.map(p=>({...p,street:0,actedAt:undefined}))}
}

export type Action='fold'|'check'|'call'|'bet'|'raise'
export function legalActions(state:BettingState,id:number){
 const p=state.players.find(p=>p.id===id)
 if(!p||p.folded||p.remaining===0||state.players.filter(p=>!p.folded).length<2)return null
 const toCall=Math.max(0,state.currentBet-p.street)
 const call=Math.min(toCall,p.remaining)
 const max=Math.min(p.remaining,pot(state)+2*toCall)
 const min=toCall+(state.currentBet===0?state.bigBlind:state.lastRaise)
 const reopened=p.actedAt===undefined||state.currentBet-p.actedAt>=state.lastRaise
 const opponentCanRespond=state.players.some(q=>q.id!==id&&!q.folded&&q.remaining>Math.max(0,state.currentBet-q.street))
 const aggressive=reopened&&opponentCanRespond&&max>toCall&&(max>=min||max===p.remaining)
 return {toCall,call,min:aggressive?Math.min(min,max):null,max:aggressive?max:null,aggressive:state.currentBet===0?'bet' as const:'raise' as const,check:toCall===0}
}
export function applyAction(state:BettingState,id:number,action:Action,amount=0):BettingState{
 const legal=legalActions(state,id)
 if(!legal)throw Error('Seat cannot act')
 const mark=(s:BettingState,folded=false):BettingState=>({...s,players:s.players.map(p=>p.id===id?{...p,folded,actedAt:s.currentBet}:p)})
 if(action==='fold')return mark(state,true)
 if(action==='check'&&legal.check)return mark(state)
 if(action==='call'&&legal.toCall>0)return mark(contribute(state,id,legal.call))
 if(action===legal.aggressive&&legal.min!==null&&legal.max!==null&&validChips(amount)&&amount>=legal.min&&amount<=legal.max){
   const next=contribute(state,id,amount)
   const currentBet=next.players.find(p=>p.id===id)!.street
   const increment=currentBet-state.currentBet
   return mark({...next,currentBet,lastRaise:Math.max(state.lastRaise,increment)})
 }
 throw Error('Illegal action or sizing')
}
