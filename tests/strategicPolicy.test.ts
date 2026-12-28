import test from 'node:test'
import assert from 'node:assert/strict'
import {actionThresholds,actionLikelihood,createStrengthEvaluator,type ActionContext} from '../src/engine/actionPolicy.ts'
test('public price and position influence policy; likelihoods sum to one',()=>{
 const context:ActionContext={check:false,call:10,pot:100,canAggress:true,aggressive:'raise',strategy:{street:'Flop',position:0,opponents:2,spr:4}}
 const profile={aggression:.2,fold:.35}
 assert.ok(actionThresholds({...context,call:80},profile,.4).foldCut<actionThresholds(context,profile,.4).foldCut)
 const late={...context,strategy:{...context.strategy!,position:1}}
 assert.ok(actionThresholds(late,profile,.4).aggression>actionThresholds(context,profile,.4).aggression)
 const sum=(['raise','call','fold'] as const).reduce((n,action)=>n+actionLikelihood({action,context,profile,board:[]},.4),0)
 assert.ok(Math.abs(sum-1)<1e-9)
})
test('direct nut flush draw boosts strategic strength without changing legacy strength',()=>{
 const strength=createStrengthEvaluator(),hole=['As','Ks','7d','2c'] as const,board=['3s','8s','Qh'] as const
 assert.ok(strength([...hole],[...board],true)>strength([...hole],[...board]))
})
