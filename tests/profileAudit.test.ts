import test from 'node:test'
import assert from 'node:assert/strict'
import {actorLegal,botActionContext,botProfiles} from '../src/engine/bots.ts'
import {startBetting,playAction,advanceRound,type Action,type BettingState} from '../src/engine/betting.ts'
import {actionThresholds} from '../src/engine/actionPolicy.ts'
import {publicTablePressure} from '../src/engine/regPolicy.ts'
import {postflopHolding} from '../src/engine/postflopHolding.ts'
import {preflopHolding} from '../src/engine/preflopPolicy.ts'
import {archivedHudHand,importedHudHand,measureHud,aggressionFactor,hudStatsReport,type HudDecision} from '../src/engine/hudStats.ts'
import {parsePokerStarsHand} from '../src/engine/handHistory.ts'
import {importedHistory} from './fixtures/importedHistory.ts'
import {playLeagueHand,leagueScenario,runLeagueMatch} from '../src/engine/opponentLeague.ts'
import type {CardCode} from '../src/engine/cards.ts'
import type {BotStyle} from '../src/engine/bots.ts'

const config={tableSize:2,stackBB:100,hands:12,seed:600259}
const doAction=(s:BettingState,a:Action)=>{const l=actorLegal(s)!;return playAction(s,s.actorId!,a,a==='call'?l.call:a==='raise'||a==='bet'?l.max!:0)}
const c=(hits:number,opportunities=1)=>({hits,opportunities})
test('legal HUD from imported hand tracks initiative, first responses and AFq with checks excluded',()=>{
 const r=measureHud(importedHudHand(parsePokerStarsHand(importedHistory,'test-salt')))
 assert.deepEqual(r[1].RFI,c(1));assert.deepEqual(r[1].Steal,c(1));assert.deepEqual(r[2]['call to steal'],c(1))
 assert.deepEqual(r[2]['3-bet'],c(0));assert.deepEqual(r[1]['Flop c-bet'],c(1))
 assert.deepEqual(r[2]['Flop call to c-bet'],c(1));assert.deepEqual(r[2]['Flop check-raise'],c(0))
 assert.deepEqual(r[2]['Flop AFq'],c(0));assert.deepEqual(r[2]['Flop Aggressive action'],c(0,2))
 assert.deepEqual(r[1]['Turn c-bet'],c(0));assert.equal(r[1]['River c-bet'],undefined)
 assert.deepEqual(r[1]['River Fold facing wager'],c(1));assert.equal(aggressionFactor(r[2],'Flop'),0)
})
test('manual history without policy metadata gives exactly the same HUD and corrupt records are excluded',()=>{
 const a=playLeagueHand(config,[botProfiles['Loose-aggressive'],botProfiles.Balanced],4)
 const manual={...a,history:a.history.map(({observation:_observation,...move})=>move)}
 assert.deepEqual(measureHud(archivedHudHand(a)),measureHud(archivedHudHand(manual)))
 const report=hudStatsReport([manual,{...manual,history:manual.history.slice(1)}])
 assert.equal(report.completed,1);assert.equal(report.skipped,1)
 const r=runLeagueMatch(config,botProfiles['Loose-aggressive'],[botProfiles.Balanced])
 assert.equal(r.hudByPosition.BB.VPIP.opportunities+r.hudByPosition['BTN/SB'].VPIP.opportunities,12)
 for(const row of Object.values(r.contextual))assert.equal(['fold','check','call','bet','raise'].reduce((n,a)=>n+row[a].hits,0),row.fold.opportunities)
})
function thresholds(state:BettingState,style:BotStyle,hole:CardCode[],board:CardCode[],opponent:BotStyle='Balanced'){
 const profile=botProfiles[style],post=board.length?postflopHolding(hole,board):undefined,pre=board.length?undefined:preflopHolding(hole)
 const ctx=botActionContext(state,profile,actorLegal(state)!,state.street==='River'?post:undefined,pre,post,publicTablePressure(state,state.actorId!,()=>botProfiles[opponent]))
 return actionThresholds(ctx,profile,.5,post,pre,post)
}
const lag='Loose-aggressive',tag='Tight-aggressive',lp='Loose-passive',tp='Tight-passive'
test('matched legal positions distinguish LAG pressure from passive play, not merely dealt ranges',()=>{
 const hole:CardCode[]=['As','Ks','9d','8c'],board:CardCode[]=['Qs','7s','2h','4d','Jc']
 let s=startBetting(leagueScenario(config,0))
 assert.ok(thresholds(s,lag,hole,[]).aggression>thresholds(s,tp,hole,[]).aggression)
 s=advanceRound(doAction(doAction(s,'raise'),'call'))
 for(let i=3;i<=5;i++){
  const prefix=board.slice(0,i),ip=doAction(s,'check')
  assert.ok(thresholds(ip,lag,hole,prefix).aggression>thresholds(ip,lp,hole,prefix).aggression)
  assert.ok(thresholds(ip,tag,hole,prefix).aggression>thresholds(ip,tp,hole,prefix).aggression)
  assert.ok(thresholds(ip,lag,hole,prefix,tp).aggression>thresholds(ip,lag,hole,prefix,lp).aggression)
  if(i<5)s=advanceRound(doAction(ip,'check'))
 }
 const faced=doAction(s,'bet')
 for(const style of [lag,tag,lp,tp] as const){
  const p=thresholds(faced,style,hole,board)
  assert.ok(Math.max(0,p.foldCut-p.aggression)<.01,style+' should not pay off a pot-sized river bet with air')
 }
})

import {responseEV} from '../src/engine/responseEV.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
test('Coach estimates more fold equity for the same IP draw against a tight rather than sticky opponent',()=>{
 let s=startBetting(leagueScenario(config,0))
 s=advanceRound(doAction(doAction(s,'raise'),'call'))
 s=doAction(s,'check')
 const base=leagueScenario(config,0)
 const hand={scenario:{...base,board:['Qs','7s','2h',null,null] as (CardCode|null)[],seats:base.seats.map(p=>({...p,cards:p.id===1?['As','Ks','9d','8c'] as CardCode[]:Array(4).fill(null)}))},betting:s}
 const view=publicEquityScenario(hand,1),e=publicActionInference(hand,view,[])
 const a=responseEV(view,s,e,tp,{},800,441,undefined,false).filter(r=>r.action==='bet').at(-1)!
 const b=responseEV(view,s,e,lp,{},800,441,undefined,false).filter(r=>r.action==='bet').at(-1)!
 assert.ok(a.allFold>b.allFold+.10)
})

import {compareProfileRate} from '../src/engine/profileAudit.ts'
test('style contracts never pass from missing or thin samples, and flag reversed frequencies',()=>{
 assert.equal(compareProfileRate({VPIP:c(4,5)},{VPIP:c(2,5)},'VPIP').status,'insufficient')
 assert.equal(compareProfileRate({VPIP:c(40,100)},{VPIP:c(50,100)},'VPIP').status,'review')
 assert.equal(compareProfileRate({VPIP:c(60,100)},{VPIP:c(50,100)},'VPIP').status,'aligned')
})

test('three- and four-bets, short-stack legal eligibility, and strict continuation after a check-raise',()=>{
 let state=startBetting(leagueScenario(config,0))
 const decisions:HudDecision[]=[]
 const act=(action:Action)=>{
  const l=actorLegal(state)!,id=state.actorId!,amount=action==='call'?l.call:action==='raise'||action==='bet'?l.min!:0
  decisions.push({state,id,street:state.street,action,amount,call:l.call,canAggress:l.max!==null})
  state=playAction(state,id,action,amount)
 }
 act('raise');act('raise');act('raise');act('call')
 state=advanceRound(state)
 act('check');act('bet');act('raise');act('call')
 state=advanceRound(state);act('check');act('bet');act('call')
 state=advanceRound(state);act('check');act('check')
 const players=[{id:1,position:'BTN/SB',folded:false,payout:100},{id:2,position:'BB',folded:false,payout:0}]
 const r=measureHud({players,decisions,boardLength:5})
 assert.deepEqual(r[2]['3-bet'],c(1));assert.deepEqual(r[1]['4-bet'],c(1))
 assert.deepEqual(r[1]['raise to 3-bet'],c(1));assert.deepEqual(r[2]['call to 4-bet'],c(1))
 assert.deepEqual(r[1]['Flop c-bet'],c(1));assert.deepEqual(r[2]['Flop check-raise'],c(1))
 assert.deepEqual(r[2]['Flop raise to c-bet'],c(1));assert.equal(r[1]['Turn c-bet'],undefined)
 assert.equal(r[1]['River c-bet'],undefined)
 const short=leagueScenario(config,0);short.seats[0].stack=200
 state=startBetting(short);decisions.length=0
 // BTN raises all-in; BB can match but cannot raise into a lone all-in.
 act('raise');assert.equal(actorLegal(state)!.max,null);act('call')
 const capped=measureHud({players,decisions,boardLength:5})
 assert.equal(capped[2]['3-bet'],undefined)
})
