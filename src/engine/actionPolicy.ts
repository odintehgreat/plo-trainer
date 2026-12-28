import type { Action } from './betting.ts'
import type { CardCode } from './cards.ts'
import { fiveCardRank } from './madeHand.ts'
import { analyzePreflop } from './preflop.ts'

export interface BotProfile {aggression:number;fold:number}
export interface ActionContext {check:boolean;call:number;canAggress:boolean;aggressive:'bet'|'raise';pot:number}
export interface ActionObservation {action:Action;board:CardCode[];context:ActionContext;profile:BotProfile}
export interface ActionInference {live:ActionObservation[][];folded:ActionObservation[][]}

/** Shared thresholds: the bot uses one random draw, aggression takes precedence over folding. */
export function actionThresholds(context:ActionContext,profile:BotProfile,strength:number){
 const aggression=context.canAggress?Math.min(0.85,profile.aggression*(0.35+1.3*strength)):0
 const foldCut=context.check?1:1-Math.max(0.02,Math.min(0.7,profile.fold+context.call/(context.pot+context.call)-0.45*strength))
 return {aggression,foldCut}
}
export function actionLikelihood(observation:ActionObservation,strength:number){
 const {context,profile,action}=observation
 const {aggression,foldCut}=actionThresholds(context,profile,strength)
 if(action===context.aggressive)return aggression
 if(action==='check')return context.check?1-aggression:0
 if(action==='fold')return context.check?0:1-Math.max(aggression,foldCut)
 if(action==='call')return context.check?0:Math.max(0,foldCut-aggression)
 return 0
}

/** Same strength heuristic as the bot, with lazy two-hole-card category caching per board.
 * Only the action-time board enters this calculation, never later cards.
 */
export function createStrengthEvaluator(){
 const boards=new Map<string,Map<string,number>>()
 return (hole:CardCode[],board:CardCode[])=>{
  if(hole.length!==4)return 0.5
  if(board.length<3){
   const pre=analyzePreflop(hole)
   if(!pre)return 0.5
   return Math.min(1,0.12+0.22*(pre.aces>=2?1:0)+0.15*(pre.suitedness==='Double-suited'?1:0)+0.07*pre.broadwayCards+0.045*pre.straightPairs)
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
  return Math.max(0.05,Math.min(0.98,0.15+category*0.105-(paired&&category<6?0.12:0)-(flushPossible&&category<5?0.12:0)))
 }
}
