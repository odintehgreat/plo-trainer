import { deck } from './scenario.ts'
import { boardNuts } from './boardIntelligence.ts'
import { fiveCardRank, compareRanks } from './madeHand.ts'
import type { CardCode } from './cards.ts'
export function analyzeBlockers(hole:CardCode[],board:CardCode[],otherBlocked:CardCode[]=[]){
 if(!hole.length||board.length<3||board.length>5)return null
 const nuts=boardNuts(board,otherBlocked)
 if(!nuts)return null
 const available=deck.filter(c=>!board.includes(c)&&!otherBlocked.includes(c))
 const pairs:CardCode[][]=[]
 for(let a=0;a<available.length;a++)for(let b=a+1;b<available.length;b++){
   const pair=[available[a],available[b]]
   let hit=false
   for(let c=0;c<board.length;c++)for(let d=c+1;d<board.length;d++)for(let e=d+1;e<board.length;e++){
     if(compareRanks(fiveCardRank([...pair,board[c],board[d],board[e]]),nuts.rank)===0)hit=true
   }
   if(hit)pairs.push(pair)
 }
 const removed=pairs.filter(pair=>pair.some(c=>hole.includes(c))).length
 return {category:nuts.category,total:pairs.length,removed,cards:hole.map(card=>({card,count:pairs.filter(pair=>pair.includes(card)).length})).filter(x=>x.count>0)}
}
