import {actionLikelihood,createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import {createCompletionSampler} from './partialEquity.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {bestMadeHand} from './madeHand.ts'
export function posteriorRanges(view:Scenario,evidence:ActionInference,trials=1500,seed=42){
 const prepared=prepareEquity(view)
 if(!prepared.input||view.seats.some(s=>s.id!==view.heroId&&s.cards.some(Boolean)))throw Error('Public scenario required')
 const sample=createCompletionSampler({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},seed)
 const strength=createStrengthEvaluator(),lines=[...evidence.live,...evidence.folded],board=prepared.input.board
 const rows=view.seats.map(s=>({id:s.id,buckets:[0,0,0],draw:0}))
 let total=0,squares=0,maxLog=-Infinity
 for(let i=0;i<trials;i++){
 const deal=sample();let log=0
 lines.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))})
 if(!Number.isFinite(log))continue
 if(log>maxLog){const scale=Math.exp(maxLog-log);total*=scale;squares*=scale*scale;for(const r of rows){r.buckets=r.buckets.map(n=>n*scale);r.draw*=scale}maxLog=log}
 const w=Math.exp(log-maxLog);total+=w;squares+=w*w
 rows.forEach((r,j)=>{
 if(r.id===view.heroId)return
 const hole=deal.players[j],v=strength(hole,board,true),rank=board.length>=3?bestMadeHand(hole,board)?.rank[0]??0:0
 const bucket=board.length<3?(v<.4?0:v<.7?1:2):(rank<2?0:rank<4?1:2)
 r.buckets[bucket]+=w
 if(board.length>=3&&board.length<5&&['s','h','d','c'].some(s=>hole.filter(c=>c[1]===s).length>=2&&board.filter(c=>c[1]===s).length===2))r.draw+=w
 })
 }
 if(!total)throw Error('No supported samples')
 return {ess:total*total/squares,preflop:board.length<3,rows:rows.filter(r=>r.id!==view.heroId).map(r=>({...r,buckets:r.buckets.map(n=>n/total),draw:r.draw/total}))}
}
