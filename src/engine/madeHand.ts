import type { CardCode } from './cards.ts'
export const categories = ['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'] as const
export function fiveCardRank(cards: CardCode[]): number[] {
 const counts=new Uint8Array(15)
 let flush=true,distinct=0
 for(const card of cards){const rank='23456789TJQKA'.indexOf(card[0])+2;if(!counts[rank]++)distinct++;if(card[1]!==cards[0][1])flush=false}
 const ranks:number[]=[],singles:number[]=[],pairs:number[]=[],trips:number[]=[],quads:number[]=[]
 for(let rank=14;rank>=2;rank--){const n=counts[rank];for(let i=0;i<n;i++)ranks.push(rank);if(n===1)singles.push(rank);else if(n===2)pairs.push(rank);else if(n===3)trips.push(rank);else if(n===4)quads.push(rank)}
 const straight=distinct===5?(ranks[0]-ranks[4]===4?ranks[0]:counts[14]&&counts[5]&&counts[4]&&counts[3]&&counts[2]?5:0):0
 if(flush&&straight)return [8,straight]
 if(quads.length)return [7,...quads,...singles]
 if(trips.length&&pairs.length)return [6,...trips,...pairs]
 if(flush)return [5,...ranks]
 if(straight)return [4,straight]
 if(trips.length)return [3,...trips,...singles]
 if(pairs.length===2)return [2,...pairs,...singles]
 if(pairs.length)return [1,...pairs,...singles]
 return [0,...ranks]
}
export function compareRanks(a: number[], b: number[]): number {
  for (let i=0;i<Math.max(a.length,b.length);i++) { const diff=(a[i]??0)-(b[i]??0); if(diff) return diff }
  return 0
}
export interface MadeHand { hole: CardCode[]; board: CardCode[]; rank: number[]; category: typeof categories[number] }
export function bestMadeHand(hole: CardCode[], board: CardCode[]): MadeHand | null {
  if (hole.length !== 4 || board.length < 3 || board.length > 5 || new Set([...hole,...board]).size !== hole.length+board.length) return null
  let best: MadeHand | null = null
  for(let a=0;a<4;a++) for(let b=a+1;b<4;b++)
    for(let c=0;c<board.length;c++) for(let d=c+1;d<board.length;d++) for(let e=d+1;e<board.length;e++) {
      const h=[hole[a],hole[b]], community=[board[c],board[d],board[e]]
      const rank=fiveCardRank([...h,...community])
      if (!best || compareRanks(rank,best.rank)>0) best={hole:h,board:community,rank,category:categories[rank[0]]}
    }
  return best
}
