import { deck } from './scenario.ts'
import { bestMadeHand, categories, compareRanks } from './madeHand.ts'
import type { CardCode } from './cards.ts'
export interface Improvement { label: string; count: number; total: number; cards: CardCode[] }
export function findImprovements(hole: CardCode[], board: CardCode[], blocked: CardCode[]): Improvement[] {
  if(hole.length!==4 || ![3,4].includes(board.length)) return []
  const current=bestMadeHand(hole,board)
  if(!current) return []
  const available=deck.filter(card=>![...hole,...board,...blocked].includes(card))
  const next=available.map(card=>bestMadeHand(hole,[...board,card])!)
  const results: Improvement[]=[]
  for(let category=current.rank[0];category<categories.length;category++){
    const cards=available.filter((_,i)=>next[i].rank[0]===category && compareRanks(next[i].rank,current.rank)>0)
    if(cards.length) results.push({label:category===current.rank[0]?'Stronger '+categories[category]: 'Improve to '+categories[category],count:cards.length,total:available.length,cards})
  }
  if(board.length===3){
    const total=available.length*(available.length-1)/2
    for(const category of [4,5,6,7,8]){
      if(category<=current.rank[0]) continue
      let count=0
      const cards=new Set<CardCode>()
      for(let a=0;a<available.length;a++) for(let b=a+1;b<available.length;b++){
        if(next[a].rank[0]>=category || next[b].rank[0]>=category) continue
        const final=bestMadeHand(hole,[...board,available[a],available[b]])!
        if(final.rank[0]===category){count++;cards.add(available[a]);cards.add(available[b])}
      }
      if(count) results.push({label:'Runner-runner '+categories[category],count,total,cards:[...cards]})
    }
  }
  return results
}
