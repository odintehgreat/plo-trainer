import test from 'node:test'
import assert from 'node:assert/strict'
import {fiveCardRank} from '../src/engine/madeHand.ts'
import type {CardCode} from '../src/engine/cards.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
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

test('rank histogram matches previous evaluator across 20000 seeded legal hands',()=>{const deck=[...'23456789TJQKA'].flatMap(r=>[...'cdhs'].map(s=>(r+s) as CardCode)),random=seededRandom(42);for(let i=0;i<20000;i++){const pool=[...deck],cards=Array.from({length:5},()=>pool.splice(Math.floor(random()*pool.length),1)[0]);assert.deepEqual(fiveCardRank(cards),referenceRank(cards))}})
