import {legalActions,pot,type Action,type BettingState} from './betting.ts'
import {actHand,type ManualHand} from './manualHand.ts'
export const botStyles=['Passive','Balanced','Aggressive'] as const
export type BotStyle=typeof botStyles[number]
export interface BotMove {id:number;action:Action;amount:number;street:string}
export function actorLegal(state:BettingState){
 if(state.actorId===null)return null
 const live=state.players.filter(p=>!p.folded)
 return legalActions(live.filter(p=>p.remaining>0).length===1?{...state,currentBet:Math.max(...live.map(p=>p.street))}:state,state.actorId)
}
export function botMove(state:BettingState,style:BotStyle,random=Math.random):BotMove{
 const legal=actorLegal(state)
 if(!legal||state.actorId===null)throw Error('No active bot')
 const aggression={Passive:0.07,Balanced:0.20,Aggressive:0.40}[style]
 const r=random()
 let action:Action,amount=0
 if(legal.min!==null&&legal.max!==null&&r<aggression){
 action=legal.aggressive
 amount=legal.min+Math.floor(random()*(legal.max-legal.min+1))
 }else if(legal.check)action='check'
 else if(r>1-Math.min(0.7,0.15+legal.call/(pot(state)+legal.call)))action='fold'
 else {action='call';amount=legal.call}
 return {id:state.actorId,action,amount,street:state.street}
}
export function runBots(hand:ManualHand,style:BotStyle,random=Math.random,limit=100){
 const moves:BotMove[]=[]
 let current=hand
 while(!current.result&&current.betting.actorId!==null&&current.betting.actorId!==current.scenario.heroId&&moves.length<limit){
 const move=botMove(current.betting,style,random)
 current=actHand(current,move.id,move.action,move.amount,random)
 moves.push(move)
 }
 return {hand:current,moves}
}
export function callOdds(state:BettingState){
 const legal=actorLegal(state)
 if(!legal||legal.call===0)return null
 return {call:legal.call,pot:pot(state),threshold:legal.call/(pot(state)+legal.call)}
}
export function opponentPrompt(move:BotMove){
 switch(move.action){
 case 'raise':case 'bet':return 'What value hands, draws or bluffs could justify this size? How does position change your interpretation?'
 case 'call':return 'Could this be a draw, a medium-strength made hand, or a slow-play? What would distinguish them?'
 case 'check':return 'Does checking indicate weakness, pot control, or a trap? What board textures favor each explanation?'
 case 'fold':return 'What does this fold change about the remaining competition for the pot?'
 }
}
