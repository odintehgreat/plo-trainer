import {legalActions,pot,type Action,type BettingState} from './betting.ts'
import {bestMadeHand} from './madeHand.ts'
import {analyzePreflop} from './preflop.ts'
import type {CardCode} from './cards.ts'
import {actHand,type ManualHand} from './manualHand.ts'
export const botStyles=['Passive','Balanced','Aggressive','Tight-passive','Loose-passive','Tight-aggressive','Loose-aggressive'] as const
export type BotStyle=typeof botStyles[number]
export interface BotProfile {aggression:number;fold:number}
export type BotOverrides=Record<number,BotProfile>
export function profileFor(style:BotStyle,overrides:BotOverrides,id:number):BotProfile{return overrides[id]??botProfiles[style]}
export interface BotMove {id:number;action:Action;amount:number;street:string;potBefore?:number;board?:CardCode[]}
export function actorLegal(state:BettingState){
 if(state.actorId===null)return null
 const live=state.players.filter(p=>!p.folded)
 return legalActions(live.filter(p=>p.remaining>0).length===1?{...state,currentBet:Math.max(...live.map(p=>p.street))}:state,state.actorId)
}
export function botMove(state:BettingState,style:BotStyle,random=Math.random,strength=0.5,override?:BotProfile):BotMove{
 const legal=actorLegal(state)
 if(!legal||state.actorId===null)throw Error('No active bot')
 const profile=override??botProfiles[style]
 const aggression=Math.min(0.85,profile.aggression*(0.35+1.3*strength))
 const r=random()
 let action:Action,amount=0
 if(legal.min!==null&&legal.max!==null&&r<aggression){
 action=legal.aggressive
 amount=legal.min+Math.floor(random()*(legal.max-legal.min+1))
 }else if(legal.check)action='check'
 else if(r>1-Math.max(0.02,Math.min(0.7,profile.fold+legal.call/(pot(state)+legal.call)-0.45*strength)))action='fold'
 else {action='call';amount=legal.call}
 return {id:state.actorId,action,amount,street:state.street,potBefore:pot(state)}
}
export function runBots(hand:ManualHand,style:BotStyle,random=Math.random,limit=100,overrides:BotOverrides={}){
 const moves:BotMove[]=[]
 let current=hand
 while(!current.result&&current.betting.actorId!==null&&current.betting.actorId!==current.scenario.heroId&&moves.length<limit){
 const move=botMove(current.betting,style,random,ownStrength(current,current.betting.actorId),overrides[current.betting.actorId])
 const beforeBoard=current.scenario.board.filter((c):c is CardCode=>c!==null)
 current=actHand(current,move.id,move.action,move.amount,random)
 moves.push({...move,board:beforeBoard})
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

export const botProfiles:Record<BotStyle,{aggression:number;fold:number}>={
 Passive:{aggression:0.07,fold:0.25},Balanced:{aggression:0.20,fold:0.35},Aggressive:{aggression:0.40,fold:0.25},
 'Tight-passive':{aggression:0.08,fold:0.55},'Loose-passive':{aggression:0.08,fold:0.12},
 'Tight-aggressive':{aggression:0.38,fold:0.55},'Loose-aggressive':{aggression:0.48,fold:0.12}
}
export function ownStrength(hand:ManualHand,id:number){
 const hole=hand.scenario.seats.find(s=>s.id===id)?.cards.filter((c):c is CardCode=>c!==null)??[]
 const board=hand.scenario.board.filter((c):c is CardCode=>c!==null)
 const pre=analyzePreflop(hole)
 if(!pre)return 0.5
 if(board.length<3)return Math.min(1,0.12+0.22*(pre.aces>=2?1:0)+0.15*(pre.suitedness==='Double-suited'?1:0)+0.07*pre.broadwayCards+0.045*pre.straightPairs)
 const made=bestMadeHand(hole,board)
 const paired=new Set(board.map(c=>c[0])).size<board.length
 const flushPossible=board.some(c=>board.filter(d=>d[1]===c[1]).length>=3)
 const category=made?.rank[0]??0
 return Math.max(0.05,Math.min(0.98,0.15+category*0.105-(paired&&category<6?0.12:0)-(flushPossible&&category<5?0.12:0)))
}
