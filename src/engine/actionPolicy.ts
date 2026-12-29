import {regularThresholds,REG_POLICY_VERSION,type RegArchetype,type TablePressure} from './regPolicy.ts'
import {postflopHolding,type PostflopHolding} from './postflopHolding.ts'
import {pot,type BettingState} from './betting.ts'
import type { Action,Street } from './betting.ts'
import type { CardCode } from './cards.ts'
import { fiveCardRank } from './madeHand.ts'
import { analyzePreflop } from './preflop.ts'
import {riverHolding,riverThresholds,RIVER_POLICY_VERSION,type RiverHolding} from './riverPolicy.ts'
import {isDoubleSuitedAces,premiumAcesThresholds,preflopHolding,preflopThresholds,PREFLOP_POLICY_VERSION,LEGACY_PREMIUM_PREFLOP_VERSION,type PreflopHolding,type PreflopRaiseTier} from './preflopPolicy.ts'

export interface ContextWeights {preAgg:number;preFold:number;threeBet:number;flopAgg:number;flopFold:number}
export interface BotProfile {archetype?:RegArchetype;aggression:number;fold:number;sizingBias?:number;streetSizingBias?:Partial<Record<Street,number>>;sizingTargets?:Partial<Record<Street,number>>;weights?:ContextWeights;headsUpWeights?:ContextWeights;targets?:{vpip:number;pfr:number;threeBet:number;flopCbet:number;foldFlopCbet:number}}
export interface ActionContext {regPolicy?:number;tablePressure?:TablePressure;eligiblePrice?:number;preflopPolicy?:number;preflopPosition?:number;preflopTier?:PreflopRaiseTier;preflopEffectiveBB?:number;riverPolicy?:number;riverPrice?:number;check:boolean;call:number;canAggress:boolean;aggressive:'bet'|'raise';pot:number;strategy?:{tableSize?:number;street:string;position:number;opponents:number;spr:number;facingRaise?:boolean;hasInitiative?:boolean};sizing?:{min:number;max:number;amount?:number}}
export interface ActionObservation {action:Action;board:CardCode[];context:ActionContext;profile:BotProfile}
export interface ActionInference {live:ActionObservation[][];folded:ActionObservation[][]}

/** Public context, stored with each observation so historical likelihoods remain reproducible. */
export function strategicContext(state:BettingState,id:number){
 const p=state.players.find(p=>p.id===id)!
 const live=state.players.filter(q=>!q.folded&&q.id!==id)
 const n=state.players.length,button=state.players.findIndex(q=>q.id===state.dealerId)
 const offset=(state.players.findIndex(q=>q.id===id)-button+n)%n
 const order=state.street==='Preflop'?(offset+(n===2?0:n-3)+n)%n:(offset+n-1)%n
 return {tableSize:n,facingRaise:state.currentBet>state.bigBlind,hasInitiative:state.initiativeId===id,street:state.street,position:order/Math.max(1,n-1),opponents:live.length,spr:Math.min(p.remaining,Math.max(0,...live.map(q=>q.remaining)))/Math.max(1,pot(state))}
}
/** A heads-up preset applies only at a two-seat table, not after folds at a
 * multiway table. Explicit fitted weights take precedence. Old observations
 * lack this field and keep their original semantics. */
export function profileAtTableSize(profile:BotProfile,tableSize?:number):BotProfile{
 return tableSize===2&&!profile.weights&&profile.headsUpWeights?{...profile,weights:profile.headsUpWeights}:profile
}
/** Shared thresholds: the bot uses one random draw, aggression takes precedence over folding. */
export function actionThresholds(context:ActionContext,profile:BotProfile,strength:number,river?:RiverHolding|null,premiumAces?:boolean|PreflopHolding,postflop?:PostflopHolding|null){
 profile=profileAtTableSize(profile,context.strategy?.tableSize)
 if(context.regPolicy!==undefined&&context.regPolicy!==REG_POLICY_VERSION)throw Error('Unknown regular policy version')
 if(context.regPolicy!==undefined&&context.strategy?.street!=='Preflop'){
  if(context.regPolicy!==REG_POLICY_VERSION||!postflop||!profile.archetype)throw Error('Regular policy requires versioned postflop assessment')
  return regularThresholds(context,profile,postflop)
 }
 if(context.riverPolicy!==undefined){
  if(context.riverPolicy!==RIVER_POLICY_VERSION||context.strategy?.street!=='River'||!river)throw Error('River policy requires a valid versioned holding assessment')
  return riverThresholds(context,profile,river)
 }
 if(context.preflopPolicy!==undefined){
  if(context.strategy?.street!=='Preflop')throw Error('Preflop policy requires a valid versioned holding assessment')
  if(context.preflopPolicy===PREFLOP_POLICY_VERSION&&premiumAces&&typeof premiumAces==='object')return preflopThresholds(context,profile,premiumAces)
  if(context.preflopPolicy!==LEGACY_PREMIUM_PREFLOP_VERSION||typeof premiumAces!=='boolean')throw Error('Preflop policy requires a valid versioned holding assessment')
  if(premiumAces)return premiumAcesThresholds(context,profile)
 }
 if(context.strategy){
 const s=context.strategy,price=context.call/Math.max(1,context.pot+context.call)
 const late=s.position-.5, crowd=Math.max(0,s.opponents-1)
 const river=s.street==='River',pre=s.street==='Preflop'
 const commitment=context.call/Math.max(1,context.pot*(s.spr+1))
 const weights=profile.weights
 const ag=weights?(pre?(s.facingRaise?weights.threeBet:weights.preAgg):s.street==='Flop'?weights.flopAgg:profile.aggression):profile.aggression
 const fo=weights?(pre?weights.preFold:s.street==='Flop'?weights.flopFold:profile.fold):profile.fold
 const aggression=context.canAggress?Math.max(0,Math.min(.85,ag*(.12+1.65*strength+.35*late-.07*crowd+(river&&strength<.35?-.12:0)))):0
 const foldCut=context.check?1:1-Math.max(.01,Math.min(.95,fo+.9*price+.2*commitment+.035*crowd-.65*strength-.12*late+(pre?.05:0)))
 return {aggression,foldCut}
 }
 const aggression=context.canAggress?Math.min(0.85,profile.aggression*(0.35+1.3*strength)):0
 const foldCut=context.check?1:1-Math.max(0.02,Math.min(0.7,profile.fold+context.call/(context.pot+context.call)-0.45*strength))
 return {aggression,foldCut}
}
export function actionLikelihood(observation:ActionObservation,strength:number,river?:RiverHolding|null,premiumAces?:boolean|PreflopHolding,postflop?:PostflopHolding|null){
 const {context,profile,action}=observation
 const {aggression,foldCut}=actionThresholds(context,profile,strength,river,premiumAces,postflop)
 if(action===context.aggressive)return aggression*(context.sizing?.amount!==undefined?sizingProbability(context.sizing.min,context.sizing.max,context.sizing.amount,strength,profile,context.strategy?.street):1)
 if(action==='check')return context.check?1-aggression:0
 if(action==='fold')return context.check?0:1-Math.max(aggression,foldCut)
 if(action==='call')return context.check?0:Math.max(0,foldCut-aggression)
 return 0
}

/** Recompute current or legacy action likelihood using the recorded public
 * version and action-time board; never put private holding features in history. */
export function holdingLikelihood(o:ActionObservation,hole:CardCode[],strength:(hole:CardCode[],board:CardCode[],strategic:boolean)=>number){
 return actionLikelihood(o,strength(hole,o.board,!!o.context.strategy),o.context.riverPolicy===RIVER_POLICY_VERSION&&o.context.regPolicy===undefined?riverHolding(hole,o.board):undefined,o.context.preflopPolicy===PREFLOP_POLICY_VERSION?preflopHolding(hole):o.context.preflopPolicy===LEGACY_PREMIUM_PREFLOP_VERSION?isDoubleSuitedAces(hole):undefined,o.context.regPolicy===REG_POLICY_VERSION&&o.context.strategy?.street!=='Preflop'?postflopHolding(hole,o.board):undefined)
}

/** Same strength heuristic as the bot, with lazy two-hole-card category caching per board.
 * Only the action-time board enters this calculation, never later cards.
 */
export function createStrengthEvaluator(){
 const boards=new Map<string,Map<string,number>>()
 return (hole:CardCode[],board:CardCode[],strategic=false)=>{
  if(hole.length!==4)return 0.5
  if(board.length<3){
   const pre=analyzePreflop(hole)
   if(!pre)return 0.5
   return Math.min(1,(strategic&&pre.suitedness!=='Double-suited'&&new Set(hole.map(c=>c[1])).size<4?.07:0)+0.12+0.22*(pre.aces>=2?1:0)+0.15*(pre.suitedness==='Double-suited'?1:0)+0.07*pre.broadwayCards+0.045*pre.straightPairs)
  }
  const key=board.join(',')
  let pairs=boards.get(key)
  if(!pairs){pairs=new Map();boards.set(key,pairs)}
  let category=0
  for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){
   const pair=[hole[a],hole[b]].sort().join(',')
   let rank=pairs.get(pair)
   if(rank===undefined){
    rank=0
    for(let c=0;c<board.length;c++)for(let d=c+1;d<board.length;d++)for(let e=d+1;e<board.length;e++){
     rank=Math.max(rank,fiveCardRank([hole[a],hole[b],board[c],board[d],board[e]])[0])
    }
    pairs.set(pair,rank)
   }
   category=Math.max(category,rank)
  }
  const paired=new Set(board.map(c=>c[0])).size<board.length
  const flushPossible=board.some(c=>board.filter(d=>d[1]===c[1]).length>=3)
  // Cheap direct-draw proxy: two suited hole cards plus two board cards;
  // rank-window coverage counts distinct possible straight-completing ranks.
  let draw=0
  if(strategic&&board.length<5){
   for(const suit of ['s','h','d','c']){
    const suited=hole.filter(c=>c[1]===suit)
    if(suited.length>=2&&board.filter(c=>c[1]===suit).length===2&&category<5)draw=Math.max(draw,suited.some(c=>c[0]==='A')?.19:.10)
   }
   const ranks='23456789TJQKA',outs=new Set<number>()
   for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)for(let k=0;k<board.length;k++)for(let l=k+1;l<board.length;l++){
    const r=[hole[i],hole[j],board[k],board[l]].map(c=>ranks.indexOf(c[0]))
    if(new Set(r).size!==4)continue
    for(let start=-1;start<=8;start++){
     const window=Array.from({length:5},(_,x)=>(start+x+13)%13)
     if(r.every(x=>window.includes(x)))window.filter(x=>!r.includes(x)).forEach(x=>outs.add(x))
    }
   }
   if(category<4)draw+=Math.min(.22,outs.size*.045)
   if(board.length===4)draw*=.75
   if(paired)draw*=.65
  }
  return Math.max(0.05,Math.min(0.98,draw+0.15+category*0.105-(paired&&category<6?0.12:0)-(flushPossible&&category<5?0.12:0)))
 }
}

/** Mixture of uniform exploration and three legal size buckets. */
export function sizingBiasFor(profile:BotProfile,street?:string){return profile.streetSizingBias?.[street as Street]??profile.sizingBias??0}
export function sizingChoices(min:number,max:number,strength:number,profile:BotProfile,street?:string){
 const sizes=[min,Math.round((min+max)/2),max]
 const large=Math.max(.1,Math.min(.8,.15+.5*strength+.2*profile.aggression+.4*Math.max(-1,Math.min(1,sizingBiasFor(profile,street)))))
 const first=.7-large*.6,second=Math.max(0,.3-large*.4)
 return {sizes,weights:[first,second,1-first-second]}
}
export function sizingProbability(min:number,max:number,amount:number,strength:number,profile:BotProfile,street?:string){
 if(amount<min||amount>max)return 0
 const {sizes,weights}=sizingChoices(min,max,strength,profile,street)
 return .25/(max-min+1)+.75*sizes.reduce((n,s,i)=>n+(s===amount?weights[i]:0),0)
}
export function sampleSizing(min:number,max:number,strength:number,profile:BotProfile,random:()=>number,street?:string){
 if(random()<.25)return min+Math.floor(random()*(max-min+1))
 const {sizes,weights}=sizingChoices(min,max,strength,profile,street),u=random()
 return u<weights[0]?sizes[0]:u<weights[0]+weights[1]?sizes[1]:sizes[2]
}
