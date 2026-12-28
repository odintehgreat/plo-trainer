import { deck } from './scenario.ts'
import type { CardCode } from './cards.ts'
import { categories, compareRanks, fiveCardRank, bestMadeHand, type MadeHand } from './madeHand.ts'

/** Strongest legal two-card combination, excluding explicitly unavailable cards. */
export function boardNuts(board: CardCode[], blocked: CardCode[] = []): MadeHand | null {
  if (board.length < 3 || board.length > 5 || new Set(board).size !== board.length) return null
  const available = deck.filter(card => !board.includes(card) && !blocked.includes(card))
  let best: MadeHand | null = null
  for (let c=0;c<board.length;c++) for (let d=c+1;d<board.length;d++) for (let e=d+1;e<board.length;e++) {
    const community=[board[c],board[d],board[e]]
    for(let a=0;a<available.length;a++) for(let b=a+1;b<available.length;b++) {
      const hole=[available[a],available[b]]
      const rank=fiveCardRank([...hole,...community])
      if (!best || compareRanks(rank,best.rank)>0) best={hole,board:community,rank,category:categories[rank[0]]}
    }
  }
  return best
}
export function nutStatus(hand: MadeHand, theoretical: MadeHand, opponentBest: MadeHand | null): string {
  if(compareRanks(hand.rank,theoretical.rank)===0) return 'Board nuts'
  if(!opponentBest || compareRanks(hand.rank,opponentBest.rank)>0) return 'Unbeatable with known blockers'
  if(compareRanks(hand.rank,opponentBest.rank)===0) return 'Tied best possible with known blockers'
  return 'Not the nuts'
}
export function boardTexture(board: CardCode[]): string[] {
  if(board.length<3) return []
  const ranks=board.map(card=>'23456789TJQKA'.indexOf(card[0])+2)
  const suits=board.map(card=>card[1])
  const counts=[...new Set(ranks)].map(rank=>ranks.filter(r=>r===rank).length).sort((a,b)=>b-a)
  const suitCounts=[...new Set(suits)].map(suit=>suits.filter(s=>s===suit).length).sort((a,b)=>b-a)
  const pairing=counts[0]===4?'Quads board':counts[0]===3?'Trips board':counts.filter(n=>n===2).length===2?'Double-paired':counts[0]===2?'Paired':'Unpaired'
  const suited=suitCounts[0]>=3?(suitCounts[0]===board.length?'Monotone':suitCounts[0]+' of one suit'):suitCounts[0]===2?(board.length===3?'Two-tone':suitCounts.filter(n=>n===2).length===2?'Double two-tone':'Two of one suit'):'Rainbow'
  const unique=new Set(ranks)
  if(unique.has(14)) unique.add(1)
  let connected=false
  for(let low=1;low<=10;low++) if([...unique].filter(rank=>rank>=low&&rank<=low+4).length>=3) connected=true
  return [pairing,suited,connected?'Straight possible':'No made straight possible']
}

/** Best current hand attainable by an opponent with zero to four fixed hole cards. */
export function opponentNuts(board: CardCode[], fixed: CardCode[], blocked: CardCode[]): MadeHand | null {
  if(fixed.length===4) return bestMadeHand(fixed,board)
  const available=deck.filter(card=>!board.includes(card)&&!blocked.includes(card)&&!fixed.includes(card))
  const candidates=[...fixed,...available]
  let best: MadeHand|null=null
  for(let a=0;a<candidates.length;a++) for(let b=a+1;b<candidates.length;b++) {
    const hole=[candidates[a],candidates[b]]
    if(hole.filter(card=>!fixed.includes(card)).length>4-fixed.length) continue
    for(let c=0;c<board.length;c++) for(let d=c+1;d<board.length;d++) for(let e=d+1;e<board.length;e++) {
      const community=[board[c],board[d],board[e]]
      const rank=fiveCardRank([...hole,...community])
      if(!best||compareRanks(rank,best.rank)>0) best={hole,board:community,rank,category:categories[rank[0]]}
    }
  }
  return best
}
