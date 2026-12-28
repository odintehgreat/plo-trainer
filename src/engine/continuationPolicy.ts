import {actorLegal} from './bots.ts'
import {pot,type BettingState,type Action} from './betting.ts'
import {strategicContext} from './actionPolicy.ts'
import {bestMadeHand} from './madeHand.ts'
import type {CardCode} from './cards.ts'
export function continuationMove(state:BettingState,hole:CardCode[],board:CardCode[],strength:number):{action:Action;amount:number}{
 const l=actorLegal(state)
 if(!l||state.actorId===null)throw Error('No continuation actor')
 const s=strategicContext(state,state.actorId),category=bestMadeHand(hole,board)?.rank[0]??0
 const price=l.call/Math.max(1,pot(state)+l.call)
 const estimate=Math.max(0,Math.min(1,strength-.09*Math.max(0,s.opponents-1)+.05*(s.position-.5)))
 const strong=category>=4&&estimate>.58
 if(l.min!==null&&l.max!==null&&strong&&estimate>price+.25)return {action:l.aggressive,amount:Math.round(l.min+(l.max-l.min)*(estimate>.8?.85:.45))}
 if(l.check)return {action:'check',amount:0}
 return estimate>=price+.08+(board.length===5?.06:0)?{action:'call',amount:l.call}:{action:'fold',amount:0}
}
