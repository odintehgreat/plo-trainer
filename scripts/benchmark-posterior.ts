import {performance} from 'node:perf_hooks'
import {presetScenario} from '../src/engine/scenario.ts'
import {beginHand} from '../src/engine/manualHand.ts'
import {publicEquityScenario} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
import type {ActionInference} from '../src/engine/actionPolicy.ts'
for(const count of [2,6,10]){
 const config=presetScenario()
 config.seats=Array.from({length:count},(_,i)=>({id:i+1,cards:[null,null,null,null],stack:200}))
 config.heroId=count===2?1:4;config.dealerId=1
 const hand=beginHand(config,seededRandom(17)),view=publicEquityScenario(hand,config.heroId)
 const evidence:ActionInference={live:view.seats.map(s=>s.id===view.heroId?[]:[{action:'call',board:[],context:{check:false,call:2,canAggress:true,aggressive:'raise',pot:6},profile:{aggression:.2,fold:.4}}]),folded:[]}
 for(const batch of [1,4]){
 const runs=[]
 for(const seed of [42,43,44]){
 const start=performance.now(),rows=responseEV(view,hand.betting,evidence,'Balanced',{},Math.floor(800/batch),seed,undefined,false,Infinity,batch)
 if(!rows.length)throw Error('Benchmark fixture must have hero acting')
 runs.push({ms:performance.now()-start,ess:rows[0].effectiveSamples,ev:rows.map(r=>r.ev)})
 }
 const mean=(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length
 console.log(JSON.stringify({count,batch,rawDeals:800,meanMs:mean(runs.map(r=>r.ms)),meanESS:mean(runs.map(r=>r.ess)),evMean:runs[0].ev.map((_,i)=>mean(runs.map(r=>r.ev[i]))),evSpread:runs[0].ev.map((_,i)=>Math.max(...runs.map(r=>r.ev[i]))-Math.min(...runs.map(r=>r.ev[i]))),runs}))
 }
}
