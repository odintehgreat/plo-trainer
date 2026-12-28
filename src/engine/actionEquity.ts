import type { EquityResult } from 'pi-poker-eval'
import { actionLikelihood,createStrengthEvaluator,type ActionInference } from './actionPolicy.ts'
import { createCompletionSampler } from './partialEquity.ts'
import type { EquityInput } from './scenario.ts'

/** Self-normalized importance sampling from a uniform joint deal.
 * All seats, including folded hidden hands, share one deck. Each public bot
 * action contributes its conditional likelihood; uniform bet sizing cancels.
 */
export function calculateActionEquity(input:EquityInput,evidence:ActionInference,seed:number,showdown:(completed:EquityInput)=>EquityResult,trials:number,onProgress?:(fraction:number)=>void){
 if(!Number.isInteger(trials)||trials<1||evidence.live.length!==input.players.length||input.ranges?.some(r=>r!==null))throw Error('Invalid action inference input')
 const observations=[...evidence.live,...evidence.folded]
 for(const line of observations)for(const o of line){
  if(o.board.length!==0&&![3,4,5].includes(o.board.length)||!o.board.every((c,i)=>input.board[i]===c))throw Error('Action board must precede the current board.')
 }
 const sample=createCompletionSampler({...input,players:[...input.players,...evidence.folded.map(()=>[])]},seed)
 const strength=createStrengthEvaluator()
 let maxLog=-Infinity,total=0,squares=0,first:EquityResult|undefined
 const sums=input.players.map(()=>({win:0,tie:0,equity:0}))
 const interval=Math.max(1,Math.floor(trials/100))
 for(let i=0;i<trials;i++){
  if(i%interval===0)onProgress?.(i/trials)
  const deal=sample()
  let log=0
  observations.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))})
  if(!Number.isFinite(log))continue
  if(log>maxLog){
   const scale=Math.exp(maxLog-log)
   total*=scale;squares*=scale*scale
   for(const sum of sums){sum.win*=scale;sum.tie*=scale;sum.equity*=scale}
   maxLog=log
  }
  const weight=Math.exp(log-maxLog)
  const result=showdown({players:deal.players.slice(0,input.players.length),board:deal.board})
  first??=result
  total+=weight;squares+=weight*weight
  result.players.forEach((p,j)=>{sums[j].win+=weight*p.win;sums[j].tie+=weight*p.tie;sums[j].equity+=weight*p.equity})
 }
 if(!first||!total)throw Error('No sampled deals support the observed actions. Try uniform equity.')
 const equity:EquityResult={...first,exact:false,runouts:trials,players:first.players.map((p,j)=>({...p,win:sums[j].win/total,tie:sums[j].tie/total,equity:sums[j].equity/total}))}
 return {equity,effectiveSamples:Math.min(trials,total*total/squares)}
}
