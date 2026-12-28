import {streets,type BettingState} from '../engine/betting.ts'
export const COLLECTION_MS=340
/** The amount actually added to the completed round, accounting for refunds.
 * Single-action playback only; instant batches and retrospective jumps skip.
 */
export function collectedWagers(previous:BettingState,next:BettingState,previousFinished:boolean,finished:boolean,actionDelta:number){
 if(previousFinished||actionDelta!==1||(!finished&&streets.indexOf(next.street)<=streets.indexOf(previous.street)))return []
 return previous.players.flatMap(p=>{
  const current=next.players.find(q=>q.id===p.id)
  const amount=current?Math.max(0,p.street+current.total-p.total):0
  return amount>0?[{id:p.id,amount}]:[]
 })
}
