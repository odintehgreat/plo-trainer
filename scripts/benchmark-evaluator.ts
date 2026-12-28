import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {fiveCardRank} from '../src/engine/madeHand.ts'
import type {CardCode} from '../src/engine/cards.ts'
function referenceRank(cards: CardCode[]): number[] {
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

const deck=[...'23456789TJQKA'].flatMap(r=>[...'cdhs'].map(s=>(r+s) as CardCode))
function* hands(){for(let a=0;a<48;a++)for(let b=a+1;b<49;b++)for(let c=b+1;c<50;c++)for(let d=c+1;d<51;d++)for(let e=d+1;e<52;e++)yield [deck[a],deck[b],deck[c],deck[d],deck[e]]}
const counts=Array(9).fill(0)
let n=0
for(const cards of hands()){const rank=fiveCardRank(cards);assert.deepEqual(rank,referenceRank(cards),cards.join(' '));counts[rank[0]]++;n++}
assert.equal(n,2598960)
assert.deepEqual(counts,[1302540,1098240,123552,54912,10200,5108,3744,624,40])
const runs=[]
for(let round=0;round<3;round++){for(const [name,rank] of (round%2?[['histogram',fiveCardRank],['reference',referenceRank]]:[['reference',referenceRank],['histogram',fiveCardRank]]) as [string,typeof fiveCardRank][]){let checksum=0;const start=performance.now();for(const cards of hands())checksum+=rank(cards)[0];runs.push({name,ms:performance.now()-start,checksum})}}
assert.ok(runs.every(r=>r.checksum===runs[0].checksum))
console.log(JSON.stringify({hands:n,counts,runs}))
