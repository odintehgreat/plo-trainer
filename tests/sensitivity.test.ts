import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedDifference,sensitivity,varyFoldPolicy,sensitivityProfile} from '../src/engine/sensitivity.ts'
import {actionThresholds,sizingProbability,sizingChoices} from '../src/engine/actionPolicy.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {beginHand} from '../src/engine/manualHand.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'

test('paired importance-weighted delta uses shared weights, including exact cancellation',()=>{
 const base=[{index:0,log:Math.log(1),payoffs:[3]},{index:1,log:Math.log(3),payoffs:[9]}]
 const variant=[{...base[0],payoffs:[5]},{...base[1],payoffs:[13]}]
 const result=pairedDifference(base,variant,(a,b)=>b[0]-a[0])
 assert.ok(Math.abs(result.mean-3.5)<1e-12)
 assert.ok(Math.abs(result.ess-1.6)<1e-12)
 assert.ok(result.margin>0)
 assert.deepEqual(pairedDifference(base,base,(a,b)=>b[0]-a[0]),{mean:0,margin:0,ess:result.ess})
 assert.throws(()=>pairedDifference(base,[{...variant[0],log:1},variant[1]],(a,b)=>b[0]-a[0]),/Unmatched/)
})
test('profile sweep clamps forward fold weights and preserves aggression, targets and input',()=>{
 const profile={aggression:.3,fold:.95,weights:{preAgg:.2,preFold:.1,threeBet:.4,flopAgg:.5,flopFold:.9}}
 const snapshot=structuredClone(profile)
 assert.deepEqual(varyFoldPolicy(profile,.2),{...profile,fold:1,weights:{...profile.weights,preFold:.30000000000000004,flopFold:1}})
 assert.equal(varyFoldPolicy(profile,-.2).weights!.preFold,0)
 assert.deepEqual(profile,snapshot)
})
test('future-street sensitivity aligns candidate sizes and EV gap changes with baseline',()=>{
 const hand=beginHand(presetScenario(),seededRandom(17)),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const args:Parameters<typeof responseEV>=[view,hand.betting,evidence,'Balanced',{},24,42,4,true]
 const before=structuredClone(args)
 const result=sensitivity(args,2)
 assert.equal(result.future,true)
 assert.deepEqual(result,sensitivity(args,2))
 assert.deepEqual(args,before)
 const [low,base,high]=result.scenarios
 const direct=responseEV(...args)
 assert.equal(base.options.length,direct.length+1)
 assert.ok(base.options.some(r=>r.risk===4&&r.action==='raise'))
 direct.forEach((row,i)=>assert.equal(base.options[i].ev,row.ev))
 for(const variant of [low,high]){
  assert.equal(variant.ess,base.ess)
  variant.options.forEach((row,i)=>{
   assert.equal(row.action,base.options[i].action)
   assert.equal(row.risk,base.options[i].risk)
   assert.ok(Math.abs(row.change.mean-(row.ev-base.options[i].ev))<1e-9)
   assert.ok(row.change.margin>=0)
  })
  assert.ok(Math.abs(variant.gapChange!.mean-(variant.gap!.mean-result.baseGap))<1e-9)
 }
 assert.ok(Math.abs(base.gap!.mean-result.baseGap)<1e-9)
 assert.ok(base.gap!.margin>=0)
 assert.equal(base.gapChange!.margin,0)
 assert.ok(base.options.every(r=>r.change.mean===0&&r.change.margin===0))
 assert.throws(()=>sensitivity(args,1),/Choose a live opponent/)
})

test('aggression and sizing variants preserve unrelated policy fields and normalize sizing',()=>{
 const base={aggression:.4,fold:.3,weights:{preAgg:.3,preFold:.2,threeBet:.5,flopAgg:.6,flopFold:.4}}
 const context={check:false,call:4,canAggress:true,aggressive:'raise' as const,pot:15,strategy:{street:'Preflop',position:.5,opponents:1,spr:4,facingRaise:true}}
 const low=sensitivityProfile(base,'aggression',-.2),high=sensitivityProfile(base,'aggression',.2)
 assert.ok(actionThresholds(context,low,.6).aggression<actionThresholds(context,high,.6).aggression)
 assert.equal(low.fold,base.fold);assert.equal(high.weights!.preFold,base.weights.preFold)
 const small=sensitivityProfile(base,'sizing',-.5),large=sensitivityProfile(base,'sizing',.5)
 assert.deepEqual(actionThresholds(context,small,.6),actionThresholds(context,large,.6))
 assert.ok(sizingChoices(4,20,.6,small).weights[2]<sizingChoices(4,20,.6,large).weights[2])
 for(const p of [small,base,large]){let sum=0;for(let n=4;n<=20;n++)sum+=sizingProbability(4,20,n,.6,p);assert.ok(Math.abs(sum-1)<1e-9)}
 assert.equal(sensitivityProfile(base,'sizing',4).sizingBias,1)
})
test('aggression changes response odds; sizing affects preflop continuation and later streets',()=>{
 const hand=beginHand(presetScenario(),seededRandom(17)),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
 const args:Parameters<typeof responseEV>=[view,hand.betting,evidence,'Balanced',{},24,42,4,false]
 const ag=sensitivity(args,2,'aggression')
 assert.equal(ag.axis,'aggression')
 assert.ok(ag.scenarios[0].options.some((r,i)=>(r.response?.raise??0)<(ag.scenarios[2].options[i].response?.raise??0)))
 const pre=sensitivity(args,2,'sizing')
 assert.equal(pre.future,false)
 assert.equal(pre.axis,'sizing')
 for(const [i,r] of pre.scenarios[1].options.entries())assert.deepEqual(pre.scenarios[0].options[i].response,r.response)
 args[8]=true
 const sizes=sensitivity(args,2,'sizing')
 assert.equal(sizes.axis,'sizing')
 assert.deepEqual(sizes.scenarios.map(s=>s.sizingBias),[-.5,0,.5])
 for(const [i,r] of sizes.scenarios[1].options.entries()){
  assert.deepEqual(sizes.scenarios[0].options[i].response,r.response)
  assert.deepEqual(sizes.scenarios[2].options[i].response,r.response)
  for(const s of sizes.scenarios){const f=s.options[i].futureAggression;if(f?.meanPosition!==null&&f?.meanPosition!==undefined)assert.ok(f.meanPosition>=0&&f.meanPosition<=1)}
 }
 assert.ok(sizes.scenarios.some(s=>s.options.some(r=>(r.futureAggression?.perPath??0)>0)))
 assert.ok(sizes.scenarios[0].options.some((r,i)=>r.futureAggression?.meanAmount!==sizes.scenarios[2].options[i].futureAggression?.meanAmount))
})
