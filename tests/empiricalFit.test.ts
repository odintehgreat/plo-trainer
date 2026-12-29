import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePokerStarsHand,parseHandHistories,parseNormalizedHistories,exportHistories,loadHistory,historyTimestamp,importedCheckpoint} from '../src/engine/handHistory.ts'
import {chronologicalSplit,publicDecisions,evaluateEmpirical,trainPublicModel,legalClasses,actionClasses,earlierResponse} from '../src/engine/empiricalFit.ts'
import {importedHistory,sixSeatHistory} from './fixtures/importedHistory.ts'
import {actorLegal} from '../src/engine/bots.ts'

const hand=(i:number,source=importedHistory)=>parsePokerStarsHand(source.replace(/Hand #\d+/, 'Hand #'+(100000+i)).replace(/10:0[01]:00 ET/, '10:'+String(i).padStart(2,'0')+':00 ET'),'test-salt')
test('timestamp parsing respects ET summer/winter, explicit UTC, invalid dates, DST ambiguity and missing timestamps',()=>{
 assert.equal(historyTimestamp('2026/12/28 10:00:00 ET'),'2026-12-28T15:00:00.000Z')
 assert.equal(historyTimestamp('2026/07/28 10:00:00 ET'),'2026-07-28T14:00:00.000Z')
 assert.equal(historyTimestamp('2026/07/28 14:00:00 UTC'),'2026-07-28T14:00:00.000Z')
 for(const text of ['2026/02/30 10:00:00 ET','2026/11/01 01:30:00 ET','2026/03/08 02:30:00 ET','2026/12/28 10:00:00 CST','no date'])assert.equal(historyTimestamp(text),undefined)
})
test('version 2 normalized round trip dedupes, validates ledger and drops unknown fields; old local records migrate and recover timestamps',()=>{
 const old=hand(1),newer=hand(2,sixSeatHistory),data=exportHistories([old,newer]),json=JSON.stringify(data)
 assert.ok(!json.includes('test-salt')&&!json.includes('SampleHero'))
 assert.deepEqual(parseNormalizedHistories(json).hands,data.hands)
 assert.equal(parseNormalizedHistories(json,data.hands).duplicates,2)
 const altered=structuredClone(data);altered.hands[0].moves[0].price=.99
 const rejected=parseNormalizedHistories(JSON.stringify(altered))
 assert.equal(rejected.errors.length,1);assert.equal(rejected.hands.length,1)
 const field=structuredClone(data) as any;field.hands[0].rawText='secret';field.hands[0].players[0].name='secret'
 assert.ok(!JSON.stringify(parseNormalizedHistories(JSON.stringify(field)).hands).includes('secret'))
 const legacy={...old,id:'PS-'+old.id.split('-').at(-1),playedAt:undefined,players:old.players.map(p=>({...p,alias:'P-'+p.alias.split('-').at(-1)}))}
 const loaded=loadHistory(JSON.stringify({version:1,salt:'test-salt',hands:[legacy]})).hands
 assert.equal(loaded[0].id,old.id);assert.equal(loaded[0].playedAt,undefined)
 const raw=importedHistory.replace(/Hand #\d+/, 'Hand #100001').replace(/10:00:00 ET/,'10:01:00 ET')
 const recovered=parseHandHistories(raw,'test-salt',loaded)
 assert.equal(recovered.duplicates,1);assert.equal(recovered.upgraded[0].playedAt,old.playedAt)
 const collision={...old,id:old.id,playedAt:newer.playedAt}
 assert.equal(parseNormalizedHistories(JSON.stringify(exportHistories([collision])),[old]).errors.length,1)
 const foreign=parsePokerStarsHand(raw,'another-salt')
 assert.notEqual(foreign.id,old.id);assert.notEqual(foreign.players[0].alias,old.players[0].alias)
})
test('chronological split excludes undated histories and never crosses equal timestamps',()=>{
 const a=hand(1),b=hand(2),c={...hand(3),playedAt:b.playedAt},d=hand(4),undated={...hand(5),playedAt:undefined}
 const split=chronologicalSplit([d,b,undated,a,c],.5)
 assert.equal(split.undated,1);assert.ok(split.train.every(h=>h.playedAt!<split.cutoff!));assert.ok(split.holdout.every(h=>h.playedAt!>=split.cutoff!))
 assert.equal(split.train.some(h=>h.id===b.id),split.train.some(h=>h.id===c.id))
 assert.equal(chronologicalSplit([b,c]).cutoff,null)
})
test('public model never inspects private cards/outcomes; action-time board and initiative are exact',()=>{
 const h=hand(1),a=publicDecisions(h).rows
 const altered={...h,players:h.players.map(p=>({...p,cards:undefined,payout:p.payout})),hero:undefined}
 assert.deepEqual(publicDecisions(altered).rows,a)
 const future={...h,board:[...h.board.slice(0,4),'7d' as const]}
 assert.deepEqual(publicDecisions(future).rows.filter(r=>r.features.street!=='River'),a.filter(r=>r.features.street!=='River'))
 assert.equal(a.find(r=>r.features.street==='Flop')?.board.length,3)
 assert.ok(a.find(r=>r.features.street==='Preflop')?.board.length===0)
 assert.equal(a.find(r=>r.moveIndex===3)?.features.initiative,'Own')
 const trained=trainPublicModel(a)
 for(const row of a){
  const p=trained.predict(row.features,true)
  assert.ok(Math.abs(Object.values(p.actions).reduce((n,x)=>n+x,0)-1)<1e-10)
  for(const ac of actionClasses)if(!legalClasses(row.features).includes(ac))assert.equal(p.actions[ac],0)
  assert.ok(p.size>=0&&p.size<=1)
 }
 const unknown={...a[0].features,alias:'unseen'}
 assert.deepEqual(trained.predict(unknown,true),trained.predict(unknown,false))
})
test('held-out prediction uses training only and deterministic public-board sample baseline; scored sizes are flexible bets only',()=>{
 const hands=Array.from({length:12},(_,i)=>hand(i+1,i%3===0?sixSeatHistory:importedHistory))
 const report=evaluateEmpirical(hands,.7,4)
 assert.deepEqual(report,evaluateEmpirical(hands.slice().reverse(),.7,4))
 assert.ok(report.trainingHands===8&&report.holdoutHands===4)
 for(const s of Object.values(report.overall)){
  assert.equal(s.n,report.holdoutDecisions);assert.ok(s.brier!==null&&s.brier>=0&&s.brier<=2);assert.ok(s.logLoss!==null&&Number.isFinite(s.logLoss));assert.ok(s.sizeMAE!==null&&s.sizeMAE>=0&&s.sizeMAE<=1)
 }
 const alternate=hands.map(h=>({...h,players:h.players.map(p=>({...p,cards:undefined})),hero:undefined}))
 assert.deepEqual(report,evaluateEmpirical(alternate,.7,4))
 const first=report.predictions[0],target=hands.find(h=>h.id===first.handId)!
 const earlier=hands.filter(h=>report.trainingIds.includes(h.id))
 const model=trainPublicModel(earlier.flatMap(h=>publicDecisions(h).rows))
 assert.deepEqual(first.individual,model.predict(first.features,true))
 assert.ok(!JSON.stringify(report).includes('SampleHero'))
 assert.ok(target.playedAt!>=report.cutoff!)
})
test('earlier-history coaching predicts only the next actor under our hypothetical action, ignores same-time and later hands',()=>{
 const target=hand(7),earlier=hand(1),later=hand(8),equal={...hand(9),playedAt:target.playedAt}
 const c=importedCheckpoint(target,0),legal=actorLegal(c.hand.betting)!
 const r=earlierResponse([earlier,target],target,c.hand.betting,'raise',legal.max!)!
 assert.equal(r.earlierHands,1)
 assert.equal(r.features.alias,target.players[1].alias)
 assert.deepEqual(r,earlierResponse([later,equal,earlier,target],target,c.hand.betting,'raise',legal.max!))
 assert.equal(earlierResponse([later,target],target,c.hand.betting,'raise',legal.max!),null)
})
