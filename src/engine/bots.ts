import {publicTablePressure,REG_POLICY_VERSION,type TablePressure} from './regPolicy.ts'
import {postflopHolding,type PostflopHolding} from './postflopHolding.ts'
import {legalActions,pot,type Action,type BettingState} from './betting.ts'
import {actionThresholds,sampleSizing,createStrengthEvaluator,strategicContext,type ActionObservation,type BotProfile} from './actionPolicy.ts'
export type {BotProfile} from './actionPolicy.ts'
import type {CardCode} from './cards.ts'
import {actHand,type ManualHand} from './manualHand.ts'
import {riverHolding,riverCallPrice,RIVER_POLICY_VERSION,type RiverHolding} from './riverPolicy.ts'
import {preflopHolding,premiumPreflopContext,type PreflopHolding} from './preflopPolicy.ts'
export const botStyles=['Passive','Balanced','Aggressive','Tight-passive','Loose-passive','Tight-aggressive','Loose-aggressive'] as const
export type BotStyle=typeof botStyles[number]
export type BotOverrides=Record<number,BotProfile>
export function profileFor(style:BotStyle,overrides:BotOverrides,id:number):BotProfile{return overrides[id]??botProfiles[style]}
export interface BotMove {id:number;action:Action;amount:number;street:string;potBefore?:number;sizing?:{min:number;max:number};board?:CardCode[];observation?:ActionObservation}
export function actorLegal(state:BettingState){
 if(state.actorId===null)return null
 const live=state.players.filter(p=>!p.folded)
 return legalActions(live.filter(p=>p.remaining>0).length===1?{...state,currentBet:Math.max(...live.map(p=>p.street))}:state,state.actorId)
}
export function botActionContext(state:BettingState,profile:BotProfile,legal:NonNullable<ReturnType<typeof actorLegal>>,river?:RiverHolding|null,premiumAces?:PreflopHolding,postflop?:PostflopHolding|null,table?:TablePressure){
 return { ...(profile.archetype&&(state.street==='Preflop'&&premiumAces||postflop)?{regPolicy:REG_POLICY_VERSION,tablePressure:table,eligiblePrice:riverCallPrice(state,legal.call)}:{}),...(premiumAces!==undefined&&state.street==='Preflop'?premiumPreflopContext(state,state.actorId!):{}),...(river&&state.street==='River'?{riverPolicy:RIVER_POLICY_VERSION,riverPrice:riverCallPrice(state,legal.call)}:{}),check:legal.check,call:legal.call,canAggress:legal.min!==null&&legal.max!==null,aggressive:legal.aggressive,pot:pot(state),strategy:strategicContext(state,state.actorId!)}
}
export function botMove(state:BettingState,style:BotStyle,random=Math.random,strength=0.5,override?:BotProfile,river?:RiverHolding|null,premiumAces?:PreflopHolding,postflop?:PostflopHolding|null,table?:TablePressure):BotMove{
 const legal=actorLegal(state)
 if(!legal||state.actorId===null)throw Error('No active bot')
 const profile=override??botProfiles[style]
 const context=botActionContext(state,profile,legal,river,premiumAces,postflop,table)
 const {aggression,foldCut}=actionThresholds(context,profile,strength,river,premiumAces,postflop)
 const r=random()
 let action:Action,amount=0
 if(legal.min!==null&&legal.max!==null&&r<aggression){
 action=legal.aggressive
 amount=sampleSizing(legal.min,legal.max,strength,profile,random,state.street)
 }else if(legal.check)action='check'
 else if(r>foldCut)action='fold'
 else {action='call';amount=legal.call}
 return {id:state.actorId,action,amount,street:state.street,potBefore:pot(state),observation:{action,board:[],context:{...context,...(action===legal.aggressive&&legal.min!==null&&legal.max!==null?{sizing:{min:legal.min,max:legal.max,amount}}:{})},profile:{...profile}}}
}
export function runBots(hand:ManualHand,style:BotStyle,random=Math.random,limit=100,overrides:BotOverrides={}){
 const moves:BotMove[]=[]
 let current=hand
 while(!current.result&&current.betting.actorId!==null&&current.betting.actorId!==current.scenario.heroId&&moves.length<limit){
 const move=botMoveForHand(current,style,random,overrides[current.betting.actorId],overrides)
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

export const botProfiles:Record<BotStyle,BotProfile>={
 Passive:{aggression:0.07,fold:0.25,archetype:'passive'},Balanced:{aggression:0.20,fold:0.35,archetype:'balanced',weights:{preAgg:.34,preFold:.30,threeBet:.28,flopAgg:.34,flopFold:.35}},Aggressive:{aggression:0.40,fold:0.25,archetype:'aggressive',sizingBias:.2},
 'Tight-passive':{aggression:.08,fold:.55,archetype:'tight-passive',headsUpWeights:{preAgg:.22,preFold:.40,threeBet:.16,flopAgg:.13,flopFold:.55}},'Loose-passive':{aggression:0.08,fold:0.12,archetype:'loose-passive'},
 'Tight-aggressive':{aggression:0.38,fold:0.55,archetype:'tight-aggressive',sizingBias:.1,weights:{preAgg:.43,preFold:.52,threeBet:.38,flopAgg:.40,flopFold:.52}},'Loose-aggressive':{aggression:0.48,fold:0.12,archetype:'loose-aggressive',sizingBias:.3,weights:{preAgg:.52,preFold:.16,threeBet:.5,flopAgg:.5,flopFold:.16}}
}
export function ownStrength(hand:ManualHand,id:number){
 const hole=hand.scenario.seats.find(s=>s.id===id)?.cards.filter((c):c is CardCode=>c!==null)??[]
 const board=hand.scenario.board.filter((c):c is CardCode=>c!==null)
 return createStrengthEvaluator()(hole,board,true)
}

/** Actual bots and calibration see only their own hole cards and current board.
 * Save public policy version, never the private holding assessment. */
export function botMoveForHand(hand:ManualHand,style:BotStyle,random=Math.random,override?:BotProfile,tableOverrides:BotOverrides={}):BotMove{
 const id=hand.betting.actorId!
 const hole=hand.scenario.seats.find(s=>s.id===id)?.cards.filter((c):c is CardCode=>c!==null)??[]
 const board=hand.scenario.board.filter((c):c is CardCode=>c!==null)
 const strength=createStrengthEvaluator()(hole,board,true),river=hand.betting.street==='River'?riverHolding(hole,board):null
 const profile=override??botProfiles[style]
 const move=botMove(hand.betting,style,random,strength,profile,river,hand.betting.street==='Preflop'?preflopHolding(hole):undefined,profile.archetype?postflopHolding(hole,board):undefined,profile.archetype?publicTablePressure(hand.betting,id,p=>profileFor(style,tableOverrides,p)):undefined)
 return {...move,board,observation:{...move.observation!,board}}
}
