import {actorLegal} from './bots.ts'
import {pot,type BettingState,type Action} from './betting.ts'
import {strategicContext} from './actionPolicy.ts'
import {createCompletionSampler} from './partialEquity.ts'
import {bestMadeHand,compareRanks} from './madeHand.ts'
import type {CardCode} from './cards.ts'
export function continuationMove(state:BettingState,hole:CardCode[],board:CardCode[],strength:number,equity?:number):{action:Action;amount:number}{
 const l=actorLegal(state)
 if(!l||state.actorId===null)throw Error('No continuation actor')
 const s=strategicContext(state,state.actorId),category=bestMadeHand(hole,board)?.rank[0]??0
 const price=l.call/Math.max(1,pot(state)+l.call)
 const estimate=equity??Math.max(0,Math.min(1,strength-.09*Math.max(0,s.opponents-1)+.05*(s.position-.5)))
 const strong=category>=4&&estimate>.58
 if(l.min!==null&&l.max!==null&&strong&&estimate>price+.25)return {action:l.aggressive,amount:Math.round(l.min+(l.max-l.min)*(estimate>.8?.85:.45))}
 if(l.check)return {action:'check',amount:0}
 return estimate>=price+.04+(category<4&&board.length<5?.08:0)?{action:'call',amount:l.call}:{action:'fold',amount:0}
}

/** Independent public-information rollouts. Opponent selection is a strength-weighted proxy, not a posterior. */
export function continuationEquity(hole:CardCode[],board:CardCode[],opponents:number,seed:number,weights:number[],strength:(h:CardCode[],b:CardCode[],s:boolean)=>number,trials=12){
 const sample=createCompletionSampler({players:[hole,...Array.from({length:opponents},()=>[])],board},seed)
 let total=0,share=0
 for(let i=0;i<trials;i++){
 const deal=sample(),hero=bestMadeHand(hole,deal.board)!.rank
 let tied=1,lost=false,w=1
 for(let j=1;j<deal.players.length;j++){
 const h=deal.players[j],rank=bestMadeHand(h,deal.board)!.rank,cmp=compareRanks(rank,hero)
 if(cmp>0)lost=true
 if(cmp===0)tied++
 w*=1+(weights[j-1]??0)*strength(h,board,true)
 }
 total+=w;share+=w*(lost?0:1/tied)
 }
 return share/total
}
