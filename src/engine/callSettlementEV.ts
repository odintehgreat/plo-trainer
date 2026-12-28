import {applyAction,returnUncalled,type BettingState} from './betting.ts'
import {actorLegal} from './bots.ts'
import {actionLikelihood,createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import {createCompletionSampler} from './partialEquity.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {settleHand,sidePots} from './settlement.ts'
/** Call now, no further betting, match existing outstanding bets where possible, then showdown. */
export function callSettlementEV(view:Scenario,state:BettingState,evidence:ActionInference,trials=1200,seed=42){
 const hero=view.heroId,legal=actorLegal(state),prepared=prepareEquity(view)
 if(!prepared.input||state.actorId!==hero||!legal||legal.call<=0)throw Error('Requires a legal call')
 if(view.seats.some(s=>s.id!==hero&&s.cards.some(c=>c!==null)))throw Error('Requires hidden opponents')
 let next=applyAction(state,hero,'call')
 // Other live players are assumed to match the current wager, capped by their stacks.
 next={...next,players:next.players.map(p=>{
 if(p.folded||p.id===hero)return p
 const n=Math.min(p.remaining,Math.max(0,next.currentBet-p.street))
 return {...p,remaining:p.remaining-n,street:p.street+n,total:p.total+n}
 })}
 next=returnUncalled({...next,actorId:null,street:'River'})
 const eligible=sidePots(next).filter(p=>p.eligible.includes(hero))
 const sample=createCompletionSampler({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},seed)
 const strength=createStrengthEvaluator(),lines=[...evidence.live,...evidence.folded]
 let weight=0,squares=0,net=0,net2=0,maxLog=-Infinity
 for(let i=0;i<trials;i++){
 const deal=sample();let log=0
 lines.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))})
 if(!Number.isFinite(log))continue
 if(log>maxLog){const scale=Math.exp(maxLog-log);weight*=scale;squares*=scale*scale;net*=scale;net2*=scale;maxLog=log}
 const w=Math.exp(log-maxLog)
 const result=settleHand(next,{...view,board:deal.board,seats:view.seats.map((s,j)=>({...s,cards:deal.players[j]}))})
 const delta=result.players.find(p=>p.id===hero)!.stack-state.players.find(p=>p.id===hero)!.remaining
 weight+=w;squares+=w*w;net+=w*delta;net2+=w*delta*delta
 }
 if(!weight)throw Error('No supported samples')
 const ev=net/weight,ess=weight*weight/squares
 return {ev,ess,margin:2*Math.sqrt(Math.max(0,net2/weight-ev*ev)/ess),eligible,call:legal.call}
}
