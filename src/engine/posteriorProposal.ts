import {createCompletionSampler,seededRandom} from './partialEquity.ts'
import {actionLikelihood,createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import type {EquityInput} from './scenario.ts'
/** Multiple-try importance sampling: choose one of K uniform deals proportional to likelihood.
 * The mean likelihood of the entire batch is the correction weight. */
export function createPosteriorProposal(input:EquityInput,evidence:ActionInference,seed:number,batch=4){
 const sample=createCompletionSampler(input,seed),random=seededRandom(seed^0x51ed270b),strength=createStrengthEvaluator(),lines=[...evidence.live,...evidence.folded]
 const conditioned=lines.some(l=>l.length)
 return (requested=batch)=>{
 const k=conditioned?requested:1
 const candidates=Array.from({length:k},()=>{const deal=sample();let log=0;lines.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))});return {deal,log}})
 const max=Math.max(...candidates.map(c=>c.log))
 if(!Number.isFinite(max))return {deal:candidates[0].deal,log:-Infinity}
 const weights=candidates.map(c=>Math.exp(c.log-max)),sum=weights.reduce((a,b)=>a+b,0)
 let u=random()*sum,index=0
 while(index<k-1&&u>=weights[index]){u-=weights[index];index++}
 return {deal:candidates[index].deal,log:max+Math.log(sum/k)}
 }
}
