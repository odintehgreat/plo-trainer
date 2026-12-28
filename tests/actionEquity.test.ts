import test from 'node:test'
import assert from 'node:assert/strict'
import {equity} from 'pi-poker-eval'
import {calculateActionEquity} from '../src/engine/actionEquity.ts'
import {actionLikelihood,createStrengthEvaluator,type ActionObservation} from '../src/engine/actionPolicy.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {runBots} from '../src/engine/bots.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
import {publicActionInference,publicEquityScenario} from '../src/engine/coaching.ts'
import {deck,presetScenario,addSeat,type EquityInput} from '../src/engine/scenario.ts'
import type {CardCode} from '../src/engine/cards.ts'
const calculate=(input:EquityInput)=>equity({variant:'PLO',players:input.players,board:input.board,method:{type:'auto',maxExact:20000,trials:1,seed:1}})
const board:CardCode[]=['As','Kd','2s','9s','7h']
const obs:ActionObservation={action:'bet',board,context:{check:true,call:0,canAggress:true,aggressive:'bet',pot:30},profile:{aggression:0.4,fold:0.3}}
test('bot probabilities partition the same random draw, including overlapping thresholds',()=>{
 for(const check of [true,false])for(const canAggress of [true,false])for(const strength of [0.05,0.5,0.98]){
  const observation={...obs,context:{...obs.context,check,canAggress,call:check?0:60}}
  const sum=(['bet','raise','check','fold','call'] as const).reduce((n,action)=>n+actionLikelihood({...observation,action},strength),0)
  assert.ok(Math.abs(sum-1)<1e-12)
 }
})
test('river betting evidence shifts actual combo-weighted equity and matches enumeration',()=>{
 const input:EquityInput={players:[['Ah','Ad','4c','5d'],['Ks','Kh','6c']],board}
 const available=deck.filter(c=>![...input.players.flat(),...board].includes(c))
 const evaluateStrength=createStrengthEvaluator()
 let weighted=0,total=0,uniform=0
 for(const c of available){
  const hole=[...input.players[1],c]
  const weight=actionLikelihood(obs,evaluateStrength(hole,board))
  const share=calculate({...input,players:[input.players[0],hole]}).players[0].equity
  weighted+=share*weight;total+=weight;uniform+=share/available.length
 }
 const expected=weighted/total
 assert.ok(expected<uniform-0.02)
 const result=calculateActionEquity(input,{live:[[],[obs]],folded:[]},42,calculate,10000)
 assert.ok(Math.abs(result.equity.players[0].equity-expected)<0.025)
 assert.ok(result.effectiveSamples>0&&result.effectiveSamples<=10000)
 // Earlier board strength is not retroactively updated by the river card.
 const early={...obs,board:board.slice(0,3)}
 assert.equal(actionLikelihood(early,evaluateStrength(['Ks','Kh','6c','8s'],early.board)),actionLikelihood(early,evaluateStrength(['Ks','Kh','6c','8h'],early.board)))
})
test('ten-seat joint inference samples folded seats without including them in showdown',()=>{
 const input:EquityInput={players:[['Ah','Ad','4c','5d'],...Array.from({length:5},()=>[])],board}
 const result=calculateActionEquity(input,{live:[[],...Array.from({length:5},()=>[obs])],folded:Array.from({length:4},()=>[])},22,deal=>{
  assert.equal(deal.players.length,6)
  assert.equal(new Set([...deal.players.flat(),...deal.board]).size,29)
  return calculate(deal)
 },250)
 assert.ok(Math.abs(result.equity.players.reduce((n,p)=>n+p.equity,0)-1)<1e-9)
 assert.ok(result.effectiveSamples>0)
 assert.throws(()=>calculateActionEquity({...input,board:board.slice(0,3)},{live:[[],[obs],[],[],[],[]],folded:[]},1,calculate,10),/precede/)
})
test('bot history carries public action-time context, not private hands',()=>{
 const rng=seededRandom(9)
 let hand=beginHand(presetScenario(),rng)
 hand=actHand(hand,1,'call',0,rng)
 const result=runBots(hand,'Balanced',rng)
 assert.ok(result.moves.length)
 for(const move of result.moves){
  assert.deepEqual(move.observation?.board,move.board)
  assert.equal(move.observation?.action,move.action)
  assert.equal(move.observation?.context.pot,move.potBefore)
  assert.ok(!('hole' in move.observation!))
 }
})

test('public evidence includes folded bots, excludes hero actions, and never reads private holdings',()=>{
 const hand=beginHand(addSeat(presetScenario()),seededRandom(5))
 const folded=hand.betting.players[2]
 folded.folded=true
 const history=[{id:folded.id,action:'fold' as const,amount:0,street:'Preflop',observation:{...obs,action:'fold' as const,board:[]}},{id:hand.scenario.heroId,action:'bet' as const,amount:2,street:'Preflop',observation:obs}]
 const view=publicEquityScenario(hand,hand.scenario.heroId)
 const evidence=publicActionInference(hand,view,history)
 assert.equal(evidence.live.flat().length,0)
 assert.equal(evidence.folded.flat().length,1)
 hand.scenario.seats[2].cards=[null,null,null,null]
 assert.deepEqual(publicActionInference(hand,view,history),evidence)
})
