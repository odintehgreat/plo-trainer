import {createPosteriorProposal} from './posteriorProposal.ts'
import {createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {boardNuts} from './boardIntelligence.ts'
import {drawFeatures} from './drawFeatures.ts'
export {drawFeatures} from './drawFeatures.ts'
import {bestMadeHand,compareRanks} from './madeHand.ts'
export function posteriorRanges(view:Scenario,evidence:ActionInference,trials=1500,seed=42){
 const prepared=prepareEquity(view)
 if(!prepared.input||view.seats.some(s=>s.id!==view.heroId&&s.cards.some(Boolean)))throw Error('Public scenario required')
 const sample=createPosteriorProposal({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},evidence,seed)
 const strength=createStrengthEvaluator(),board=prepared.input.board
 const nuts=boardNuts(board)
 const rows=view.seats.map(s=>({id:s.id,buckets:[0,0,0],draw:0,nuts:0,nutFlush:0,wrap:0,straightDraw:0,missed:0}))
 let total=0,squares=0,maxLog=-Infinity
 for(let i=0;i<trials;i++){
 const {deal,log}=sample()
 if(!Number.isFinite(log))continue
 if(log>maxLog){const scale=Math.exp(maxLog-log);total*=scale;squares*=scale*scale;for(const r of rows){r.buckets=r.buckets.map(n=>n*scale);r.draw*=scale;r.nuts*=scale;r.nutFlush*=scale;r.wrap*=scale;r.straightDraw*=scale;r.missed*=scale}maxLog=log}
 const w=Math.exp(log-maxLog);total+=w;squares+=w*w
 rows.forEach((r,j)=>{
 if(r.id===view.heroId)return
 const hole=deal.players[j],v=strength(hole,board,true),made=board.length>=3?bestMadeHand(hole,board):null,rank=made?.rank[0]??0
 const bucket=board.length<3?(v<.4?0:v<.7?1:2):(rank<2?0:rank<4?1:2)
 r.buckets[bucket]+=w
 if(made&&nuts&&compareRanks(made.rank,nuts.rank)===0)r.nuts+=w
 const d=drawFeatures(hole,board,rank)
 if(d.flush)r.draw+=w
 if(d.nutFlush)r.nutFlush+=w
 if(d.straightOuts>0)r.straightDraw+=w
 if(d.straightOuts>8)r.wrap+=w
 if(board.length===5&&rank<4){
 const prior=board.slice(0,4),old=bestMadeHand(hole,prior)?.rank[0]??0,features=drawFeatures(hole,prior,old)
 if(features.flush||features.straightOuts>0)r.missed+=w
 }
 })
 }
 if(!total)throw Error('No supported samples')
 return {ess:total*total/squares,preflop:board.length<3,rows:rows.filter(r=>r.id!==view.heroId).map(r=>({...r,buckets:r.buckets.map(n=>n/total),draw:r.draw/total,nuts:r.nuts/total,nutFlush:r.nutFlush/total,wrap:r.wrap/total,straightDraw:r.straightDraw/total,missed:r.missed/total}))}
}
