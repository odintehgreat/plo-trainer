import { CARD_RANKS, CARD_SUITS, type CardCode } from './cards.ts'
export function analyzePreflop(hole: CardCode[]) {
  if (hole.length !== 4 || new Set(hole).size !== 4) return null
  const ranks = hole.map(c=>14-CARD_RANKS.indexOf(c[0] as typeof CARD_RANKS[number])).sort((a,b)=>b-a)
  const unique = [...new Set(ranks)]
  const groups = unique.map(rank=>({rank,count:ranks.filter(r=>r===rank).length}))
  const pairs = groups.filter(g=>g.count===2).map(g=>g.rank)
  const rankPattern = groups.some(g=>g.count===4)?'Four of a kind in hand':groups.some(g=>g.count===3)?'Trips in hand':pairs.length===2?'Double-paired':pairs.length===1?'Single-paired':'Unpaired'
  const suits = CARD_SUITS.map(suit=>({suit,count:hole.filter(c=>c[1]===suit).length,ace:hole.includes(`A${suit}`)})).filter(s=>s.count>0).sort((a,b)=>b.count-a.count)
  const suitedness = suits[0].count===4?'Four of one suit':suits[0].count===3?'Three of one suit':suits[0].count===2?(suits[1]?.count===2?'Double-suited':'Single-suited'):'Rainbow'
  const gaps = unique.slice(1).map((rank,i)=>unique[i]-rank-1)
  const wheelRanks = unique.map(r=>r===14?1:r).sort((a,b)=>a-b)
  const windows = Array.from({length:10},(_,i)=>i+1)
  const straightPairs = new Set<string>()
  for(let a=0;a<unique.length;a++)for(let b=a+1;b<unique.length;b++){
    const pair=[unique[a],unique[b]]
    if(windows.some(low=>pair.every(r=>(r>=low&&r<=low+4)||(r===14&&low===1))))straightPairs.add(pair.join(','))
  }
  const rundown=unique.length===4 && gaps.every(g=>g===0)
  return {ranks,rankPattern,suitedness,suits,gaps,rundown,wheelConnected:wheelRanks.length===4&&wheelRanks[3]-wheelRanks[0]<=4&&wheelRanks[0]===1,straightPairs:straightPairs.size,broadwayCards:ranks.filter(r=>r>=10).length,aces:ranks.filter(r=>r===14).length}
}
