import test from 'node:test'
import assert from 'node:assert/strict'
import {botProfiles} from '../src/engine/bots.ts'
import {profileAtTableSize} from '../src/engine/actionPolicy.ts'
import {frozenRegularsV1} from '../src/engine/frozenRegulars.ts'
import {runLeagueMatch,pairedLeagueComparison,playLeagueHand,leagueReturns,clusteredLeagueSummary} from '../src/engine/opponentLeague.ts'
const config={tableSize:2,stackBB:25,hands:12,seed:9123}
test('duplicate-deal heads-up league is reciprocal and seats/positions are balanced',()=>{
 const a=runLeagueMatch(config,botProfiles['Loose-aggressive'],[botProfiles.Balanced])
 const b=runLeagueMatch(config,botProfiles.Balanced,[botProfiles['Loose-aggressive']])
 assert.ok(Math.abs(a.netBB+b.netBB)<1e-8)
 assert.equal(a.independentDeals,6)
 assert.equal(a.byPosition.BB.hands,6);assert.equal(a.byPosition['BTN/SB'].hands,6)
 assert.equal(a.hud.VPIP.opportunities,12)
 assert.equal(Object.values(a.byExit).reduce((n,r)=>n+r.hands,0),12)
 assert.deepEqual(a,runLeagueMatch(config,botProfiles['Loose-aggressive'],[botProfiles.Balanced]))
})
test('duplicate blocks are the sampling units; paired results compare the same deals',()=>{
 const d=clusteredLeagueSummary([1,-1,2,-2],2)
 assert.equal(d.standardErrorBB100,0);assert.equal(d.independentDeals,2)
 assert.equal(pairedLeagueComparison([2,2,3,3],[1,1,2,2],2).bbPer100,100)
 assert.equal(pairedLeagueComparison([2,2],[1,1],2).standardErrorBB100,null)
 assert.throws(()=>runLeagueMatch({...config,hands:11},botProfiles.Balanced,[botProfiles.Balanced]))
 assert.throws(()=>pairedLeagueComparison([1],[1,2],2))
})
test('league rake is separate from legal play and chips reconcile for all seats',()=>{
 const c={...config,tableSize:6,hands:12}
 const a=runLeagueMatch(c,botProfiles['Loose-passive'],Array(5).fill(botProfiles.Balanced))
 const b=runLeagueMatch({...c,rake:{fraction:.05,capBB:3}},botProfiles['Loose-passive'],Array(5).fill(botProfiles.Balanced))
 assert.deepEqual(a.hud,b.hud);assert.ok(b.netBB<=a.netBB);assert.ok(b.totalRakeBB>=0)
 const hand=playLeagueHand(config,[botProfiles.Balanced,botProfiles['Loose-aggressive']],0).hand
 const r=leagueReturns(hand,{fraction:.05,capBB:3})
 assert.ok(Math.abs(r.returns.reduce((n,p)=>n+p.netBB,0)+r.rakeBB)<1e-8)
})
test('only tight-passive gets a two-seat preset; explicit weights and multiway behavior remain unchanged',()=>{
 for(const style of ['Passive','Loose-passive'] as const)assert.deepEqual(botProfiles[style],frozenRegularsV1[style])
 const p=botProfiles['Tight-passive'],frozen=frozenRegularsV1['Tight-passive']
 assert.equal(p.fold,frozen.fold);assert.equal(p.headsUpWeights!.flopFold,frozen.fold)
 assert.deepEqual(profileAtTableSize(p,6),p)
 assert.deepEqual(profileAtTableSize(p,2).weights,p.headsUpWeights)
 assert.deepEqual(profileAtTableSize({...p,weights:{...p.headsUpWeights!,preFold:.6}},2).weights!.preFold,.6)
 const c={...config,tableSize:6,hands:12}
 const a=runLeagueMatch(c,p,Array(5).fill(botProfiles.Balanced)),b=runLeagueMatch(c,frozen,Array(5).fill(botProfiles.Balanced))
 assert.deepEqual(a.returns,b.returns)
 const oldCandidate={...frozen,weights:p.headsUpWeights}
 assert.deepEqual(runLeagueMatch(config,p,[botProfiles.Balanced]).returns,runLeagueMatch(config,oldCandidate,[botProfiles.Balanced]).returns)
})
