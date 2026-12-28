import { deck } from './scenario.ts'
import { boardNuts } from './boardIntelligence.ts'
import { bestMadeHand, compareRanks, fiveCardRank } from './madeHand.ts'
import type { CardCode } from './cards.ts'
export interface Draw { kind: 'straight' | 'flush'; label: string; outs: CardCode[]; nutOuts: CardCode[]; availableCount: number; hole: CardCode[]; board: CardCode[] }
/** Next-card completions, not necessarily winning outs. Existing made straights/flushes are excluded per category. */
export function findDraws(hole: CardCode[], board: CardCode[], blocked: CardCode[] = []): Draw[] {
  if(hole.length!==4 || ![3,4].includes(board.length) || new Set([...hole,...board]).size!==hole.length+board.length) return []
  const available=deck.filter(card=>![...hole,...board,...blocked].includes(card))
  const result: Draw[]=[]
  const nutCache = new Map<CardCode, boolean>()
  function makesNuts(card: CardCode): boolean {
    const cached = nutCache.get(card)
    if(cached !== undefined) return cached
    const next = [...board,card]
    const hand = bestMadeHand(hole,next)
    const nuts = boardNuts(next)
    const isNut = !!hand && !!nuts && compareRanks(hand.rank,nuts.rank)===0
    nutCache.set(card,isNut)
    return isNut
  }
  for(const kind of ['straight','flush'] as const) {
    const qualifies=(rank:number[])=>kind==='straight'?(rank[0]===4||rank[0]===8):(rank[0]===5||rank[0]===8)
    const pairs: CardCode[][]=[]
    for(let a=0;a<4;a++) for(let b=a+1;b<4;b++) pairs.push([hole[a],hole[b]])
    const triples=(cards:CardCode[])=>{const out:CardCode[][]=[];for(let a=0;a<cards.length;a++)for(let b=a+1;b<cards.length;b++)for(let c=b+1;c<cards.length;c++)out.push([cards[a],cards[b],cards[c]]);return out}
    if(pairs.some(pair=>triples(board).some(triple=>qualifies(fiveCardRank([...pair,...triple]))))) continue
    const outs:CardCode[]=[], contributingHole=new Set<CardCode>(), contributingBoard=new Set<CardCode>()
    for(const card of available) {
      let hit=false
      for(const pair of pairs) for(const triple of triples([...board,card])) {
        if(!triple.includes(card)||!qualifies(fiveCardRank([...pair,...triple]))) continue
        hit=true;pair.forEach(c=>contributingHole.add(c));triple.filter(c=>c!==card).forEach(c=>contributingBoard.add(c))
      }
      if(hit) outs.push(card)
    }
    if(outs.length) result.push({kind,label:kind==='flush'?'Flush draw':outs.length>8?'Wrap straight draw':'Straight draw',outs,nutOuts:outs.filter(makesNuts),availableCount:available.length,hole:[...contributingHole],board:[...contributingBoard]})
  }
  return result
}
