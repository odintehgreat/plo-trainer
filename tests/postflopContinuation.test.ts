import test from 'node:test'
import assert from 'node:assert/strict'
import {postflopHolding} from '../src/engine/postflopHolding.ts'
import {postflopContinuation} from '../src/engine/postflopContinuation.ts'
import {actorLegal} from '../src/engine/bots.ts'
import {playAction} from '../src/engine/betting.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {nutValueBetSession} from './fixtures/nutValueBet.ts'
import type {CardCode} from '../src/engine/cards.ts'
test('current-street continuation distinguishes board-only air, strong draws, nutted value and eligible price',()=>{
 const {hand}=nutValueBetSession(),state=hand.betting
 const after=playAction(playAction(state,1,'bet',10),2,'raise',30)
 const legal=actorLegal(after)!
 const board:CardCode[]=['As','Ks','Qs','2d','3c']
 const nuts=postflopHolding(['Js','Ts','4h','5h'],board)!
 const weak=postflopHolding(['7h','8h','9d','Tc'],board)!
 assert.equal(nuts.nuts,true)
 assert.equal(postflopContinuation(after,nuts).action,legal.aggressive)
 assert.equal(postflopContinuation(after,weak).action,'fold')
 const flop:CardCode[]=['2s','9s','Th']
 const draw=postflopHolding(['As','Ks','Js','Qh'],flop)!
 const air=postflopHolding(['7h','5h','4d','3c'],flop)!
 assert.ok(draw.drawPotential>air.drawPotential)
 const cheap={...after,street:'Flop' as const,currentBet:12,players:after.players.map(p=>p.id===2?{...p,street:12,total:27,remaining:73}:p)}
 assert.equal(postflopContinuation(cheap,draw).action,'call')
 assert.equal(postflopContinuation(cheap,air).action,'fold')
})
test('river royal flush is never forfeited at first opposing aggression; forecast and branch math remain coherent',()=>{
 const {hand}=nutValueBetSession(),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const samples:number[][]=[]
 const rows=responseEV(view,hand.betting,evidence,'Aggressive',{},260,42,30,false,Infinity,undefined,t=>samples.push(t.payoffs))
 assert.ok(rows.some(r=>r.reraise>0),'fixture must actually see an opponent bet or raise')
 assert.ok(samples.flat().every(x=>x>=0),'a royal flush cannot lose chips in this scenario')
 for(const r of rows){
  assert.equal(r.branchEV.aggression,0)
  assert.ok(Math.abs(r.ev-r.branchEV.uncontested-r.branchEV.contested-r.branchEV.aggression-r.futureDelta)<1e-8)
  for(const v of r.responses)assert.ok(v.reached===0||Math.abs(v.fold+v.call+v.check+v.raise-1)<1e-8)
 }
})
