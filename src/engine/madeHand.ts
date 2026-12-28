import type { CardCode } from './cards.ts'
export const categories = ['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'] as const
export function fiveCardRank(cards: CardCode[]): number[] {
  const ranks = cards.map(card => '23456789TJQKA'.indexOf(card[0]) + 2).sort((a,b) => b-a)
  const groups = [...new Set(ranks)].map(rank => ({ rank, count: ranks.filter(r => r === rank).length })).sort((a,b) => b.count-a.count || b.rank-a.rank)
  const flush = cards.every(card => card[1] === cards[0][1])
  const straight = groups.length === 5 ? (ranks[0]-ranks[4] === 4 ? ranks[0] : ranks.join(',') === '14,5,4,3,2' ? 5 : 0) : 0
  if (flush && straight) return [8,straight]
  if (groups[0].count === 4) return [7,...groups.map(g=>g.rank)]
  if (groups[0].count === 3 && groups[1].count === 2) return [6,...groups.map(g=>g.rank)]
  if (flush) return [5,...ranks]
  if (straight) return [4,straight]
  if (groups[0].count === 3) return [3,...groups.map(g=>g.rank)]
  if (groups[0].count === 2 && groups[1].count === 2) return [2,...groups.map(g=>g.rank)]
  if (groups[0].count === 2) return [1,...groups.map(g=>g.rank)]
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
