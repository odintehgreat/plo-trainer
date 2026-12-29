import {replayImported,type ImportedHand,type ImportedMove} from './handHistory.ts'
import {playAction,type Action,type BettingState,type Street} from './betting.ts'
import {actorLegal,botActionContext,botProfiles,type BotStyle} from './bots.ts'
import {frozenRegularsV1} from './frozenRegulars.ts'
import {importedProfiles} from './importedProfiles.ts'
import {deck} from './scenario.ts'
import {seededRandom} from './partialEquity.ts'
import {actionThresholds,createStrengthEvaluator,sizingChoices} from './actionPolicy.ts'
import {preflopHolding} from './preflopPolicy.ts'
import {postflopHolding} from './postflopHolding.ts'
import {riverCallPrice} from './riverPolicy.ts'
import {publicTablePressure} from './regPolicy.ts'
import type {CardCode} from './cards.ts'

export const actionClasses=['fold','check','call','aggression'] as const
export type ActionClass=typeof actionClasses[number]
type Distribution=Record<ActionClass,number>
const zero=():Distribution=>({fold:0,check:0,call:0,aggression:0})
export interface PublicFeatures {alias:string;tableSize:number;street:Street;position:string;price:'Free'|'Cheap'|'Medium'|'High';initiative:'Own'|'Other'|'None';crowd:'Heads-up'|'Multiway';legal:string}
export interface PublicDecision {handId:string;moveIndex:number;features:PublicFeatures;state:BettingState;board:CardCode[];action:ActionClass;size:number|null}
/** Whole-hand chronological split; tied timestamps never straddle a boundary.
 * No use of undated records, import order, or poker outcomes to choose a split. */
export function chronologicalSplit(hands:readonly ImportedHand[],fraction=.7){
 if(!Number.isFinite(fraction)||fraction<=0||fraction>=1)throw Error('Training fraction must be between zero and one')
 const dated=hands.filter(h=>h.playedAt&&Number.isFinite(Date.parse(h.playedAt))).slice().sort((a,b)=>a.playedAt!.localeCompare(b.playedAt!)||a.id.localeCompare(b.id))
 const desired=dated.length*fraction
 const boundaries=dated.flatMap((h,i)=>i>0&&h.playedAt!==dated[i-1].playedAt?[i]:[])
 const boundary=boundaries.sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired)||a-b)[0]
 if(boundary===undefined)return {train:[] as ImportedHand[],holdout:[] as ImportedHand[],undated:hands.length-dated.length,cutoff:null,dated:dated.length}
 return {train:dated.slice(0,boundary),holdout:dated.slice(boundary),undated:hands.length-dated.length,cutoff:dated[boundary].playedAt!,dated:dated.length}
}
export function legalClasses(f:PublicFeatures):ActionClass[]{return f.legal.split(',') as ActionClass[]}
function features(h:ImportedHand,s:BettingState,m:Pick<ImportedMove,'seat'|'call'|'price'|'canRaise'|'opponents'>):PublicFeatures{
 const p=h.players.find(p=>p.seat===m.seat)!
 return {alias:p.alias,tableSize:h.players.length,street:s.street,position:p.position,price:m.call===0?'Free':m.price<.15?'Cheap':m.price<.30?'Medium':'High',initiative:s.initiativeId===undefined?'None':s.initiativeId===m.seat?'Own':'Other',crowd:m.opponents===1?'Heads-up':'Multiway',legal:(m.call===0?['check']:['fold','call']).concat(m.canRaise?['aggression']:[]).join(',')}
}
/** Model samples retain only public state and the action label. No actual
 * private holdings, future board, payouts, winner, raw text or showdown flag. */
export function publicDecisions(h:ImportedHand){
 const rows:PublicDecision[]=[]
 let excluded=0
 replayImported(h,(state,m,moveIndex,board)=>{
  const f=features(h,state,m),action:ActionClass=m.action==='bet'||m.action==='raise'?'aggression':m.action
  // Free folds are permitted by the ledger but not modeled by the bot.
  // Forced check-only actions have no predictive choice to score.
  if(!legalClasses(f).includes(action)||legalClasses(f).length<2){excluded++;return}
  const size=action==='aggression'&&m.min!==null&&m.max!==null&&m.max>m.min?(m.amount-m.min)/(m.max-m.min):null
  rows.push({handId:h.id,moveIndex,features:f,state,board,action,size})
 })
 return {rows,excluded}
}
type Bucket={n:number;counts:Distribution;sizeN:number;sizeSum:number}
const empty=():Bucket=>({n:0,counts:zero(),sizeN:0,sizeSum:0})
const key=(...parts:unknown[])=>JSON.stringify(parts)
function keys(f:PublicFeatures){
 const {tableSize,street,position,price,initiative,crowd,legal,alias}=f
 return {pool:[key('legal',legal),key('table',legal,tableSize),key('street',legal,tableSize,street),key('context',legal,tableSize,street,position,price,initiative,crowd)],individual:[key('player',alias,legal,tableSize),key('player street',alias,legal,tableSize,street),key('player context',alias,legal,tableSize,street,position,price,initiative,crowd)]}
}
export interface EmpiricalPrediction {actions:Distribution;size:number;contextN:number;playerN:number;playerSizeN:number}
export function trainPublicModel(rows:readonly PublicDecision[]){
 const map=new Map<string,Bucket>()
 for(const r of rows){
  const k=keys(r.features)
  for(const id of [...k.pool,...k.individual]){
   const b=map.get(id)??empty();b.n++;b.counts[r.action]++;if(r.size!==null){b.sizeN++;b.sizeSum+=r.size}map.set(id,b)
  }
 }
 function predict(f:PublicFeatures,personal:boolean):EmpiricalPrediction{
  const k=keys(f),legal=legalClasses(f),actions=zero()
  for(const a of legal)actions[a]=1/legal.length
  let size=.5
  // Fixed pseudocounts selected before evaluation, not tuned on holdout.
  for(const [i,id] of [...k.pool,...(personal?k.individual:[])].entries()){
   const b=map.get(id);if(!b)continue
   const prior=i===0?8:i<4?24:40
   for(const a of legal)actions[a]=(b.counts[a]+prior*actions[a])/(b.n+prior)
   size=(b.sizeSum+prior*size)/(b.sizeN+prior)
  }
  return {actions,size,contextN:map.get(k.pool.at(-1)!)?.n??0,playerN:map.get(k.individual.at(-1)!)?.n??0,playerSizeN:map.get(k.individual.at(-1)!)?.sizeN??0}
 }
 return {predict,buckets:map.size}
}
/** Separate coaching evidence: predict the next public same-street action
 * after a hypothetical hero wager. The real action/outcome of this hand and
 * all same-time/later hands are excluded from fitting. */
export function earlierResponse(hands:readonly ImportedHand[],target:ImportedHand,state:BettingState,action:Action,amount:number){
 if(!target.playedAt||state.actorId!==target.hero)return null
 const earlier=hands.filter(h=>h.playedAt&&h.playedAt<target.playedAt!)
 if(!earlier.length)return null
 const next=playAction(state,state.actorId!,action,amount),legal=actorLegal(next)
 if(!legal||next.actorId===target.hero)return null
 const f=features(target,next,{seat:next.actorId!,call:legal.call,price:riverCallPrice(next,legal.call),canRaise:legal.max!==null,opponents:next.players.filter(p=>!p.folded&&p.id!==next.actorId).length})
 if(legalClasses(f).length<2)return null
 const model=trainPublicModel(earlier.flatMap(h=>publicDecisions(h).rows))
 return {features:f,earlierHands:earlier.length,pooled:model.predict(f,false),individual:model.predict(f,true)}
}
function policyForecast(r:PublicDecision,style:BotStyle,samples:number,seed:number,randomHoles:CardCode[][]){
 const {state,board}=r,legal=actorLegal(state)!,strengthEval=createStrengthEvaluator()
 const profiles=[frozenRegularsV1[style],botProfiles[style]]
 const totals=profiles.map(()=>({actions:zero(),sizeWeight:0,sizeSum:0}))
 const pressure=profiles.map(p=>publicTablePressure(state,state.actorId!,()=>p))
 for(const hole of randomHoles){
  const strength=strengthEval(hole,board,true),pre=state.street==='Preflop'?preflopHolding(hole):undefined,post=state.street==='Preflop'?undefined:postflopHolding(hole,board)
  for(const [j,p] of profiles.entries()){
   const ctx=botActionContext(state,p,legal,state.street==='River'?post:undefined,pre,post,pressure[j])
   const {aggression,foldCut}=actionThresholds(ctx,p,strength,undefined,pre,post),t=totals[j]
   const ag=legal.max===null?0:aggression
   t.actions.aggression+=ag
   if(legal.check)t.actions.check+=1-ag
   else{t.actions.call+=Math.max(0,foldCut-ag);t.actions.fold+=1-Math.max(ag,foldCut)}
   if(legal.min!==null&&legal.max!==null&&legal.max>legal.min){
    const {sizes,weights}=sizingChoices(legal.min,legal.max,strength,p,state.street)
    const mean=.25*.5+.75*sizes.reduce((v,n,i)=>v+weights[i]*(n-legal.min!)/(legal.max!-legal.min!),0)
    t.sizeWeight+=ag;t.sizeSum+=ag*mean
   }
  }
 }
 return totals.map(t=>({actions:Object.fromEntries(actionClasses.map(a=>[a,t.actions[a]/samples])) as Distribution,size:t.sizeWeight?t.sizeSum/t.sizeWeight:.5,seed}))
}
function hash(s:string){let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0}
function sampleHoles(board:CardCode[],count:number,seed:number){
 const cards=deck.filter(c=>!board.includes(c)),rng=seededRandom(seed)
 return Array.from({length:count},()=>{const pool=[...cards];return Array.from({length:4},(_,i)=>{const j=i+Math.floor(rng()*(pool.length-i));[pool[i],pool[j]]=[pool[j],pool[i]];return pool[i]})})
}
export const modelNames=['Uniform legal','Frozen preset','Current preset','Pooled fit','Individual fit'] as const
type ModelName=typeof modelNames[number]
type Forecast={actions:Distribution;size:number}
type Metric={n:number;logLoss:number;brier:number;correct:number;sizeN:number;sizeAbs:number}
const metric=():Metric=>({n:0,logLoss:0,brier:0,correct:0,sizeN:0,sizeAbs:0})
type ScoreSet=Record<ModelName,Metric>
function scoreSet(){return Object.fromEntries(modelNames.map(m=>[m,metric()])) as ScoreSet}
function score(s:Metric,r:PublicDecision,p:Forecast){
 s.n++;s.logLoss-=Math.log(Math.max(1e-9,p.actions[r.action]))
 s.brier+=actionClasses.reduce((v,a)=>v+(p.actions[a]-Number(a===r.action))**2,0)
 const top=legalClasses(r.features).reduce((a,b)=>p.actions[a]>=p.actions[b]?a:b)
 s.correct+=Number(top===r.action)
 if(r.size!==null){s.sizeN++;s.sizeAbs+=Math.abs(r.size-p.size)}
}
const summarize=(s:ScoreSet)=>Object.fromEntries(modelNames.map(k=>{const m=s[k];return [k,{n:m.n,logLoss:m.n?m.logLoss/m.n:null,brier:m.n?m.brier/m.n:null,accuracy:m.n?m.correct/m.n:null,sizeN:m.sizeN,sizeMAE:m.sizeN?m.sizeAbs/m.sizeN:null}]})) as Record<ModelName,{n:number;logLoss:number|null;brier:number|null;accuracy:number|null;sizeN:number;sizeMAE:number|null}>
/** Whole-hand split and train-only player classification. The baselines
 * integrate shared uniformly sampled private cards, not the actual holdings,
 * and do not estimate ranges from previous actions. Same public data for all. */
export function evaluateEmpirical(hands:readonly ImportedHand[],fraction=.7,samples=24,onProgress?:(fraction:number)=>void){
 if(!Number.isInteger(samples)||samples<4||samples>128)throw Error('Choose 4–128 baseline hole samples')
 const split=chronologicalSplit(hands,fraction)
 if(!split.train.length||!split.holdout.length)throw Error('Need at least two distinct dated hand timestamps; reimport original text to date older hands')
 const training=split.train.flatMap(h=>publicDecisions(h).rows),hold=split.holdout.map(publicDecisions),rows=hold.flatMap(h=>h.rows)
 if(!training.length||!rows.length)throw Error('Need choice-bearing decisions on both sides of the time split')
 const model=trainPublicModel(training),profiles=new Map(importedProfiles(split.train).map(p=>[p.alias+':'+p.tableSize,p.archetype??'Balanced']))
 const total=scoreSet(),groups=new Map<string,ScoreSet>(),predictions: {handId:string;moveIndex:number;features:PublicFeatures;observed:ActionClass;observedSize:number|null;referenceStyle:BotStyle;pooled:EmpiricalPrediction;individual:EmpiricalPrediction;baseline:Forecast[]}[]=[]
 let seen=0
 for(const r of rows){
  const f=r.features,style=profiles.get(f.alias+':'+f.tableSize)??'Balanced',seed=hash(r.handId+':'+r.moveIndex),hole=sampleHoles(r.board,samples,seed)
  const [frozen,current]=policyForecast(r,style,samples,seed,hole),uniform=zero()
  for(const a of legalClasses(f))uniform[a]=1/legalClasses(f).length
  const pooled=model.predict(f,false),individual=model.predict(f,true),forecasts=[{actions:uniform,size:.5},frozen,current,pooled,individual]
  const bins=['Street: '+f.street,'Position: '+f.position,'Price: '+f.price,'Initiative: '+f.initiative,'Table: '+f.tableSize,'Crowd: '+f.crowd,'Player: '+f.alias+' · '+f.tableSize+' seats']
  for(const k of bins){const s=groups.get(k)??scoreSet();forecasts.forEach((v,i)=>score(s[modelNames[i]],r,v));groups.set(k,s)}
  forecasts.forEach((v,i)=>score(total[modelNames[i]],r,v))
  predictions.push({handId:r.handId,moveIndex:r.moveIndex,features:f,observed:r.action,observedSize:r.size,referenceStyle:style,pooled,individual,baseline:[frozen,current]})
  seen++;if(seen%20===0||seen===rows.length)onProgress?.(seen/rows.length)
 }
 return {version:1,method:'public-hierarchy-v1',snapshot:'f5920fa regular v1',samples,fraction,cutoff:split.cutoff,trainingHands:split.train.length,holdoutHands:split.holdout.length,undatedHands:split.undated,trainingDecisions:training.length,holdoutDecisions:rows.length,excludedHoldout:hold.reduce((n,x)=>n+x.excluded,0),buckets:model.buckets,trainingIds:split.train.map(h=>h.id),holdoutIds:split.holdout.map(h=>h.id),overall:summarize(total),groups:Object.fromEntries([...groups].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,summarize(v)])),predictions}
}
export type EmpiricalReport=ReturnType<typeof evaluateEmpirical>
