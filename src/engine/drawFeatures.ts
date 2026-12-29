import {deck} from './scenario.ts'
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
