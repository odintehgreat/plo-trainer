import {applyAction,returnUncalled,pot,type BettingState} from './betting.ts'
import {actorLegal} from './bots.ts'
import {sidePots} from './settlement.ts'

/** Public counterfactual: acting player calls, others match outstanding bets
 * within their stacks, unmatched chips return, no further betting. */
export function projectCall(state:BettingState){
 const id=state.actorId,legal=actorLegal(state)
 if(id===null||!legal||legal.call<=0)return null
 const live=state.players.filter(p=>!p.folded)
 const adjusted=live.filter(p=>p.remaining>0).length===1?{...state,currentBet:Math.max(...live.map(p=>p.street))}:state
 let next=applyAction(adjusted,id,'call')
 next={...next,players:next.players.map(p=>{
  if(p.folded||p.id===id)return p
  const n=Math.min(p.remaining,Math.max(0,next.currentBet-p.street))
  return {...p,remaining:p.remaining-n,street:p.street+n,total:p.total+n}
 })}
 next=returnUncalled({...next,actorId:null,street:'River'})
 const call=legal.call,cost=state.players.find(p=>p.id===id)!.remaining-next.players.find(p=>p.id===id)!.remaining
 const pots=sidePots(next).map((p,index)=>({...p,index,canWin:p.eligible.includes(id)}))
 const eligibleTotal=pots.filter(p=>p.canWin).reduce((s,p)=>s+p.amount,0)
 const total=pot(next)
 return {next,call,cost,pots,eligibleTotal,ineligibleTotal:total-eligibleTotal,total,breakEven:eligibleTotal>0?cost/eligibleTotal:0}
}
