import type {BettingState} from './betting.ts'
import {actionLikelihood,createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import {createCompletionSampler} from './partialEquity.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {settleHand} from './settlement.ts'
import {projectCall} from './callProjection.ts'
/** Call now, no further betting, match existing outstanding bets where possible, then showdown. */
export function callSettlementEV(view:Scenario,state:BettingState,evidence:ActionInference,trials=1200,seed=42,budgetMs=Infinity){
 const hero=view.heroId,projection=projectCall(state),prepared=prepareEquity(view)
 if(!prepared.input||state.actorId!==hero||!projection)throw Error('Requires a legal call')
 if(view.seats.some(s=>s.id!==hero&&s.cards.some(c=>c!==null)))throw Error('Requires hidden opponents')
 const {next,pots,cost}=projection
 const eligible=pots.filter(p=>p.canWin)
 const sample=createCompletionSampler({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},seed)
 const strength=createStrengthEvaluator(),lines=[...evidence.live,...evidence.folded]
 let weight=0,squares=0,net=0,net2=0,maxLog=-Infinity,proposals=0
 const payouts=pots.map(()=>0),started=performance.now()
 for(let i=0;i<trials;i++){
 if(i>=1&&performance.now()-started>=budgetMs)break
 proposals++
 const deal=sample();let log=0
 lines.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))})
 if(!Number.isFinite(log))continue
 if(log>maxLog){const scale=Math.exp(maxLog-log);weight*=scale;squares*=scale*scale;net*=scale;net2*=scale;payouts.forEach((p,j)=>{payouts[j]=p*scale});maxLog=log}
 const w=Math.exp(log-maxLog)
 const result=settleHand(next,{...view,board:deal.board,seats:view.seats.map((s,j)=>({...s,cards:deal.players[j]}))})
 result.awards.forEach((award,j)=>{
  const index=award.winners.indexOf(hero)
  if(index>=0)payouts[j]+=w*(Math.floor(award.amount/award.winners.length)+(index<award.amount%award.winners.length?1:0))
 })
 const delta=result.players.find(p=>p.id===hero)!.stack-state.players.find(p=>p.id===hero)!.remaining
 weight+=w;squares+=w*w;net+=w*delta;net2+=w*delta*delta
 }
 if(!weight)throw Error('No supported samples')
 const ev=net/weight,ess=weight*weight/squares
 const estimates=pots.map((p,j)=>({...p,expectedPayout:payouts[j]/weight,share:payouts[j]/weight/p.amount}))
 return {ev,ess,margin:2*Math.sqrt(Math.max(0,net2/weight-ev*ev)/ess),eligible,call:projection.call,cost,proposals,pots:estimates,expectedPayout:estimates.reduce((s,p)=>s+p.expectedPayout,0)}
}
