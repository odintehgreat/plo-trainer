import {responseEV,type ResponseTrial} from './responseEV.ts'
import {profileFor} from './bots.ts'
import type {BotProfile} from './actionPolicy.ts'
import {responseBatch} from './samplingPolicy.ts'
import type {ActionEstimate} from './actionRecommendation.ts'

export function varyFoldPolicy(base:BotProfile,delta:number):BotProfile{
 const shift=(n:number)=>Math.max(0,Math.min(1,n+delta))
 return {...base,fold:shift(base.fold),weights:base.weights?{...base.weights,preFold:shift(base.weights.preFold),flopFold:shift(base.weights.flopFold)}:undefined,...(base.headsUpWeights?{headsUpWeights:{...base.headsUpWeights,preFold:shift(base.headsUpWeights.preFold),flopFold:shift(base.headsUpWeights.flopFold)}}:{})}
}

export type SensitivityAxis='fold'|'aggression'|'sizing'
export const sensitivityAxes=['fold','aggression','sizing'] as const
export function sensitivityProfile(base:BotProfile,axis:SensitivityAxis,delta:number):BotProfile{
 if(delta===0)return base
 const shift=(n:number)=>Math.max(0,Math.min(1,n+delta))
 if(axis==='fold')return varyFoldPolicy(base,delta)
 if(axis==='aggression')return {...base,aggression:shift(base.aggression),weights:base.weights?{...base.weights,preAgg:shift(base.weights.preAgg),threeBet:shift(base.weights.threeBet),flopAgg:shift(base.weights.flopAgg)}:undefined,...(base.headsUpWeights?{headsUpWeights:{...base.headsUpWeights,preAgg:shift(base.headsUpWeights.preAgg),threeBet:shift(base.headsUpWeights.threeBet),flopAgg:shift(base.headsUpWeights.flopAgg)}}:{})}
 return {...base,sizingBias:Math.max(-1,Math.min(1,(base.sizingBias??0)+delta)),...(base.streetSizingBias?{streetSizingBias:Object.fromEntries(Object.entries(base.streetSizingBias).map(([street,bias])=>[street,Math.max(-1,Math.min(1,bias+delta))]))}:{})}
}

/** Self-normalized importance-weighted paired difference and approximate two-SE margin.
 * Same posterior proposals and weights are required, not independent-run margins. */
export function pairedDifference(base:ResponseTrial[],variant:ResponseTrial[],value:(a:number[],b:number[])=>number){
 if(!base.length||base.length!==variant.length)throw Error('Unmatched sensitivity proposals')
 const maxLog=Math.max(...base.map(t=>t.log))
 let total=0,squares=0,sum=0
 const pairs=base.map((a,i)=>{
  const b=variant[i]
  if(a.index!==b.index||a.log!==b.log||a.payoffs.length!==b.payoffs.length)throw Error('Unmatched sensitivity proposals')
  const w=Math.exp(a.log-maxLog),d=value(a.payoffs,b.payoffs)
  total+=w;squares+=w*w;sum+=w*d
  return {w,d}
 })
 const mean=sum/total
 return {mean,margin:2*Math.sqrt(pairs.reduce((n,{w,d})=>n+w*w*(d-mean)**2,0))/total,ess:total*total/squares}
}

export function sensitivity(args:Parameters<typeof responseEV>,id:number,axis:SensitivityAxis='fold'){
 const [view,state,evidence,style,overrides,trials=256,seed=42,selected,future=true]=args
 if(!view.seats.some(s=>s.id===id&&id!==view.heroId)||!state.players.some(p=>p.id===id&&!p.folded&&p.remaining>0))throw Error('Choose a live opponent with chips remaining')
 if(!sensitivityAxes.includes(axis))throw Error('Unknown sensitivity axis')
 const premium=state.street==='Preflop'
 if(axis==='sizing'&&!premium&&(!future||state.street==='River'))throw Error('Sizing sensitivity needs possible future streets')
 const base=profileFor(style,overrides,id)
 // Fixed proposal count and batch across variants. No wall-clock early stop:
 // differing stopping points would invalidate the pairing.
 const batch=responseBatch(view.seats.length,[...evidence.live,...evidence.folded].reduce((n,l)=>n+l.length,0))
 const run=(delta:number)=>{
  const samples:ResponseTrial[]=[]
  const profile=sensitivityProfile(base,axis,delta)
  const rows=responseEV(view,state,evidence,style,{...overrides,[id]:profile},trials,seed,selected,future,Infinity,batch,t=>samples.push(t),id)
  const options:ActionEstimate[]=rows.map(r=>({action:r.action,risk:r.risk,ev:r.ev,margin:r.margin,effectiveSamples:r.effectiveSamples}))
  if(rows.some(r=>r.action==='call'))options.push({action:'fold',risk:0,ev:0,margin:0,effectiveSamples:Infinity})
  return {delta,profile,options,samples,rows}
 }
 const baseline=run(0)
 if(!baseline.options.length)throw Error('No legal decision to compare')
 const [first,second]=baseline.options.map((r,i)=>({...r,i})).sort((a,b)=>b.ev-a.ev)
 const payoff=(values:number[],index:number)=>values[index]??0 // explicit zero-EV fold
 const baseGap=second?first.ev-second.ev:0
 const step=axis==='sizing'?.5:.2
 const scenarios=[run(-step),baseline,run(step)].map(r=>{
  const changes=r.options.map((option,i)=>({...option,response:r.rows[i]?.responses.find(p=>p.id===id)??null,futureAggression:r.rows[i]?.futureAggression??null,change:pairedDifference(baseline.samples,r.samples,(a,b)=>payoff(b,i)-payoff(a,i))}))
  const gap=second?pairedDifference(r.samples,r.samples,(_a,b)=>payoff(b,first.i)-payoff(b,second.i)):null
  const gapChange=second?pairedDifference(baseline.samples,r.samples,(a,b)=>(payoff(b,first.i)-payoff(b,second.i))-(payoff(a,first.i)-payoff(a,second.i))):null
  const best=[...changes].sort((a,b)=>b.ev-a.ev)[0]
  return {delta:r.delta,fold:r.profile.fold,aggression:r.profile.aggression,sizingBias:r.profile.sizingBias??0,weights:r.profile.weights,options:changes,best,gap,gapChange,ess:changes[0].change.ess}
 })
 return {axis,future,trials,seed,batch,first,second,baseGap,scenarios}
}
