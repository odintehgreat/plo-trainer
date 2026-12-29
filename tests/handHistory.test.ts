import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePokerStarsHand,parseHandHistories,loadHistory,importedCheckpoint} from '../src/engine/handHistory.ts'
import {importedProfiles,importedProfileSeed} from '../src/engine/importedProfiles.ts'
import {importedHistory,sixSeatHistory} from './fixtures/importedHistory.ts'
test('imports a complete PLO cash hand in integer cents, verifies bets/refunds and preserves only known end-of-hand cards',()=>{
 const h=parsePokerStarsHand(importedHistory,'test-salt')
 assert.equal(h.blinds.big,100);assert.equal(h.pot,1400);assert.equal(h.rake,50)
 assert.equal(h.hero,1);assert.equal(h.moves[0].amount,250);assert.equal(h.moves[1].amount,200)
 assert.equal(h.moves.at(-1)?.action,'fold')
 assert.equal(h.players[1].cards,undefined)
 assert.equal(h.players[1].payout,1350)
 assert.ok(!JSON.stringify(h).includes('SampleHero'))
 assert.ok(h.moves.every(m=>m.amount>=0&&m.price>=0&&m.price<=1))
})
test('rejects incomplete, wrong game, wrong action order, duplicate cards, pot and raise errors without silently repairing',()=>{
 for(const altered of [
  importedHistory.replace('Omaha Pot Limit','Hold’em No Limit'),
  importedHistory.replace('SampleVillain: calls $2','SampleHero: calls $2'),
  importedHistory.replace('raises $2 to $3','raises $2 to $9.50'),
  importedHistory.replace('[9s 8d 2h] [4c]','[9s 8d 2h] [As]'),
  importedHistory.replace('Total pot $14','Total pot $16'),
  importedHistory.replace('SampleVillain collected','SampleHero collected'),
  importedHistory.replace('Uncalled bet ($10)','Uncalled bet ($9)'),
  importedHistory.slice(0,-35)
 ])assert.throws(()=>parsePokerStarsHand(altered,'salt'))
})
test('batch dedupes locally across imports and keeps table sizes, opportunity counts and sparse profile labels separate',()=>{
 const first=parseHandHistories(importedHistory+'\n'+sixSeatHistory+'\n'+importedHistory,'salt')
 assert.equal(first.hands.length,2);assert.equal(first.duplicates,1);assert.equal(first.errors.length,0)
 const next=parseHandHistories(importedHistory,'salt',first.hands)
 assert.equal(next.duplicates,1);assert.equal(next.hands.length,0)
 const rows=importedProfiles(first.hands),hero=first.hands[0].players[0].alias
 const hu=rows.find(r=>r.alias===hero&&r.tableSize===2)!
 assert.deepEqual(hu.counts.VPIP,{hits:1,opportunities:1})
 assert.deepEqual(hu.counts['Flop c-bet'],{hits:1,opportunities:1})
 const villain=rows.find(r=>r.alias===first.hands[0].players[1].alias&&r.tableSize===2)!
 assert.deepEqual(villain.counts['Flop fold to c-bet'],{hits:0,opportunities:1})
 assert.equal(hu.archetype,null)
 assert.equal(importedProfileSeed(hu),null)
 const six=first.hands[1],sample=importedProfiles(Array.from({length:80},(_,i)=>({...six,id:String(i)}))).find(r=>r.alias===six.players[3].alias)!
 assert.equal(sample.archetype,'Loose-aggressive')
 assert.equal(importedProfileSeed(sample)?.targets?.pfr,100)
 assert.equal(loadHistory(JSON.stringify({version:1,salt:'salt',hands:first.hands})).hands.length,2)
})

test('coaching imported decisions uses only the exact public prefix and own known cards',()=>{
 const showdown=importedHistory.replace('SampleHero: folds\nUncalled bet ($10) returned to SampleVillain\nSampleVillain collected $13.50','SampleHero: calls $10\n*** SHOW DOWN ***\nSampleHero: shows [As Ks Qh Jh]\nSampleVillain: shows [9h 9d Ah Ad]\nSampleVillain collected $33.50').replace('Total pot $14','Total pot $34')
 const h=parsePokerStarsHand(showdown,'salt')
 const i=h.moves.findIndex(m=>m.street==='Flop'&&m.seat===h.hero)
 const c=importedCheckpoint(h,i)
 assert.equal(c.hand.betting.street,'Flop')
 assert.equal(c.hand.betting.actorId,h.hero)
 assert.deepEqual(c.hand.scenario.board,['9s','8d','2h',null,null])
 assert.ok(c.hand.scenario.seats.find(s=>s.id!==h.hero)?.cards.every(card=>!card))
 assert.ok(c.history.every(m=>!m.observation))
 assert.equal(c.history.length,i)
 assert.equal('result' in c.hand,false)
})
