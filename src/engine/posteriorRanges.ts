import {actionLikelihood,createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import {createCompletionSampler} from './partialEquity.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {boardNuts} from './boardIntelligence.ts'
import {deck} from './scenario.ts'
import {bestMadeHand,compareRanks} from './madeHand.ts'
export function posteriorRanges(view:Scenario,evidence:ActionInference,trials=1500,seed=42){
 const prepared=prepareEquity(view)
 if(!prepared.input||view.seats.some(s=>s.id!==view.heroId&&s.cards.some(Boolean)))throw Error('Public scenario required')
 const sample=createCompletionSampler({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},seed)
 const strength=createStrengthEvaluator(),lines=[...evidence.live,...evidence.folded],board=prepared.input.board
 const nuts=boardNuts(board)
 const rows=view.seats.map(s=>({id:s.id,buckets:[0,0,0],draw:0,nuts:0,nutFlush:0,wrap:0,straightDraw:0,missed:0}))
 let total=0,squares=0,maxLog=-Infinity
 for(let i=0;i<trials;i++){
 const deal=sample();let log=0
 lines.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))})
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

import type {CardCode} from './cards.ts'
/** Direct rank completions, not guaranteed winning outs. Ace-high flush draw is a proxy, not board nuts. */
export function drawFeatures(hole:CardCode[],board:CardCode[],rank:number){
 let flush=false,nutFlush=false
 const outs=new Set<number>(),ranks='23456789TJQKA'
 if(board.length<3||board.length>4)return {flush,nutFlush,straightOuts:0}
 for(const s of ['s','h','d','c']){
 const suited=hole.filter(c=>c[1]===s)
 if(rank<5&&suited.length>=2&&board.filter(c=>c[1]===s).length===2){flush=true;if(suited.some(c=>c[0]==='A'))nutFlush=true}
 }
 if(rank<4)for(let a=0;a<hole.length;a++)for(let b=a+1;b<hole.length;b++)for(let c=0;c<board.length;c++)for(let d=c+1;d<board.length;d++){
 const four=[hole[a],hole[b],board[c],board[d]].map(c=>ranks.indexOf(c[0]))
 if(new Set(four).size!==4)continue
 for(let start=-1;start<=8;start++){
 const window=Array.from({length:5},(_,i)=>(start+i+13)%13)
 if(four.every(n=>window.includes(n)))window.filter(n=>!four.includes(n)).forEach(n=>outs.add(n))
 }
 }
 return {flush,nutFlush,straightOuts:deck.filter(c=>!hole.includes(c)&&!board.includes(c)&&outs.has(ranks.indexOf(c[0]))).length}
}
