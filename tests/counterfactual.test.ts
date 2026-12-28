import test from 'node:test'
import assert from 'node:assert/strict'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {advanceBranch,continueBranch,startBranch,type Checkpoint} from '../src/engine/counterfactual.ts'
import {actorLegal} from '../src/engine/bots.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
import {presetScenario} from '../src/engine/scenario.ts'
test('alternative starts at checkpoint, preserves private deal and original, and settles independently',()=>{
 const hand=beginHand(presetScenario(),seededRandom(12))
 const checkpoint:Checkpoint={hand,history:[],chosen:{id:1,action:'fold',amount:0,street:'Preflop'},style:'Balanced',overrides:{}}
 const original=actHand(hand,1,'fold')
 const saved=structuredClone({checkpoint,original})
 const random=seededRandom(25)
 let branch=startBranch(checkpoint)
 assert.notEqual(branch.hand,hand)
 assert.deepEqual(branch.hand.scenario,hand.scenario)
 assert.throws(()=>advanceBranch(branch,checkpoint,'fold'),/different action/)
 branch=advanceBranch(branch,checkpoint,'call',0,random)
 assert.equal(branch.history[0].action,'call')
 for(let i=0;i<500&&!branch.hand.result;i++){
  if(branch.hand.betting.actorId===1){
   const legal=actorLegal(branch.hand.betting)!
   branch=advanceBranch(branch,checkpoint,legal.check?'check':'call',0,random)
  }else branch=continueBranch(branch,checkpoint,random)
 }
 assert.ok(branch.hand.result)
 assert.equal(branch.hand.result.players.reduce((n,p)=>n+p.stack,0),400)
 assert.deepEqual({checkpoint,original},saved)
 assert.deepEqual(startBranch(checkpoint).history,[])
})
