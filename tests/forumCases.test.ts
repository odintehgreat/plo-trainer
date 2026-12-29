import test from 'node:test'
import assert from 'node:assert/strict'
import {buildRiverRaiseCase} from '../src/engine/forumCases.ts'
import {actorLegal} from '../src/engine/bots.ts'
import {pot} from '../src/engine/betting.ts'
test('real incomplete forum decision reconstructs legal public amounts and no private opponent cards or outcome',()=>{
 const {hand,history}=buildRiverRaiseCase()
 assert.equal(hand.betting.actorId,2)
 assert.equal(hand.betting.street,'River')
 assert.equal(pot(hand.betting),10000)
 assert.equal(actorLegal(hand.betting)?.call,5000)
 assert.equal(hand.scenario.seats.filter(s=>s.id!==2).flatMap(s=>s.cards).filter(Boolean).length,0)
 assert.equal(history.some(m=>!!m.observation),false)
 assert.equal('result' in hand,false)
})

import {forumHands,forumDecisions} from '../src/engine/forumCases.ts'
import {position} from '../src/engine/scenario.ts'
test('every curated hand and decision obeys PLO action order, sizing, cards and exact public-prefix boundary',()=>{
 assert.ok(forumHands.length>=50)
 assert.equal(new Set(forumHands.map(h=>h.id)).size,forumHands.length)
 let n=0
 for(const source of forumHands){
  assert.ok(source.source.startsWith('https://'));assert.equal(source.hypotheses.length,2)
  for(const d of forumDecisions(source)){
   n++
   assert.equal(d.hand.betting.actorId,source.hero,source.id)
   assert.equal(d.history.length,d.index,source.id)
   assert.equal(d.hand.betting.street,d.street)
   assert.equal(d.hand.scenario.board.filter(Boolean).length, d.street==='Preflop'?0:d.street==='Flop'?3:d.street==='Turn'?4:5)
   assert.deepEqual(d.hand.scenario.seats.find(s=>s.id===source.hero)?.cards,source.hole)
   assert.equal(d.hand.scenario.seats.filter(s=>s.id!==source.hero).flatMap(s=>s.cards).filter(Boolean).length,0)
   assert.ok(d.history.every(m=>!m.observation))
   assert.equal('result' in d.hand,false)
   assert.ok(position(d.hand.scenario,source.hero))
  }
 }
 assert.ok(n>=190)
})
test('earlier decisions do not include later actions, outcomes or board',()=>{
 const c=forumHands.find(h=>h.id==='hu-full-house')!
 const [early,,,river]=forumDecisions(c)
 assert.equal(early.hand.scenario.board.filter(Boolean).length,0)
 assert.equal(river.hand.scenario.board.filter(Boolean).length,5)
 assert.equal(river.original?.action,'call')
 assert.ok(c.outcome)
 assert.equal(JSON.stringify(early.hand).includes('Ac Qh'),false)
})
