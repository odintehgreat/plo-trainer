import test from 'node:test'
import assert from 'node:assert/strict'
import {capturePrediction,observePrediction,predictionCalibration,type ResponseRow} from '../src/engine/predictionCalibration.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
import type {BotMove} from '../src/engine/bots.ts'
import type {Checkpoint} from '../src/engine/counterfactual.ts'
import type {ArchivedHand} from '../src/engine/sessionArchive.ts'
const hand=beginHand(addSeat(presetScenario()))
const chosen:BotMove={id:1,action:'raise',amount:6,street:'Preflop'}
const row={action:'raise',risk:6,effectiveSamples:240,proposals:600,responses:[{id:2,reached:1,effectiveSamples:240,fold:.2,call:.6,check:0,raise:.2},{id:3,reached:.5,effectiveSamples:120,fold:.25,call:.5,check:0,raise:.25}]} as ResponseRow
const prediction=capturePrediction([row],chosen,{infer:true,future:true})!
const checkpoint:Checkpoint={hand,history:[],chosen,style:'Balanced',overrides:{},prediction}
const move=(id:number,action:BotMove['action'],street:BotMove['street']='Preflop'):BotMove=>({id,action,street,amount:0})
const history=[chosen,move(2,'raise'),move(3,'call'),move(1,'call'),move(3,'check','Flop')]
test('snapshot is exact-action only, copied and contains only public response probabilities',()=>{
 assert.equal(capturePrediction([row],{...chosen,amount:7},{infer:true,future:true}),undefined)
 assert.equal(capturePrediction([row],chosen),undefined)
 assert.equal(prediction.seats[0].call,.6)
 const copy=structuredClone(row);copy.responses[0].call=.1
 assert.equal(prediction.seats[0].call,.6)
 assert.deepEqual(Object.keys(prediction.seats[0]).sort(),['id','reached','effectiveSamples','fold','call','check','raise'].sort())
 assert.deepEqual(JSON.parse(JSON.stringify(prediction)),prediction)
})
test('first aggression is included and stops further reach; later streets and hero choices excluded',()=>{
 const observations=observePrediction(checkpoint,history)!
 assert.equal(observations[0].actual,'raise')
 assert.equal(observations[1].actual,null)
 assert.equal(observePrediction(checkpoint,[chosen,move(2,'call'),move(3,'check','Flop')])![1].actual,null)
 assert.equal(observePrediction(checkpoint,[chosen,move(2,'call'),move(1,'check'),move(3,'check')])![1].actual,null)
 assert.equal(observePrediction(checkpoint,[{...chosen,amount:8},...history.slice(1)]),null)
 assert.equal(observePrediction({...checkpoint,prediction:undefined},history),null)
 assert.equal(observePrediction({...checkpoint,history:[move(3,'fold')]},[move(3,'call'),...history]),null)
 assert.equal(observePrediction(checkpoint,[chosen,move(2,'bet')])![0].actual,'raise')
})
test('calibration groups completed checkpoints and separately scores reach and conditional action',()=>{
 const finished=actHand(beginHand(presetScenario()),1,'fold')
 const archive:ArchivedHand={number:1,hand:finished,history,checkpoints:[checkpoint,{...checkpoint,prediction:undefined}]}
 const [g]=predictionCalibration([archive,{...archive,hand}])
 assert.equal(g.tableSize,3);assert.equal(g.street,'Preflop')
 assert.equal(g.decisions,2);assert.equal(g.missing,1)
 assert.equal(g.opportunities,2);assert.equal(g.reached,1);assert.equal(g.actionCount,1)
 assert.equal(g.reachBrier,.125)
 assert.ok(Math.abs(g.actionBrier!-1.04)<1e-9)
 assert.equal(g.actions.raise.actual,1);assert.equal(g.actions.raise.predicted,.2)
 assert.equal(g.actions.call.bins.reduce((n,b)=>n+b.count,0),1)
 assert.equal(g.reachBins.reduce((n,b)=>n+b.count,0),2)
})
test('zero-reach seat that actually acts scores reach but not an unsupported conditional action',()=>{
 const c={...checkpoint,prediction:{...prediction,seats:[{...prediction.seats[0],reached:0,fold:0,call:0,check:0,raise:0,effectiveSamples:0}]}}
 const o=observePrediction(c,history)![0]
 assert.equal(o.actual,'raise')
 assert.equal(o.actionScored,false)
})
