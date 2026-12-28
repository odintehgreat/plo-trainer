import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedActionMoments} from '../src/engine/pairedActionEV.ts'
import {actionGap,recommendAction,type ActionEstimate} from '../src/engine/actionRecommendation.ts'
import {decisionFeedback} from '../src/engine/decisionFeedback.ts'
import {pairedDifference} from '../src/engine/sensitivity.ts'
const keys=[{action:'call',risk:2},{action:'raise',risk:6},{action:'fold',risk:0}]
test('shared deal variance cancels even when individual EVs are noisy',()=>{
 const m=pairedActionMoments(keys)
 for(const n of [-100,100,-100,100])m.add([n+10,n+8,0],1)
 const p=m.finish()
 assert.equal(p[0][0].gap,2)
 assert.equal(p[0][0].margin,0)
 assert.equal(p[1][0].gap,-2)
 assert.ok(p[0][1].margin>0)
})
test('online rescaling agrees with stored weighted paired estimate',()=>{
 const m=pairedActionMoments(keys.slice(0,2))
 const samples=[{index:0,log:-20,payoffs:[7,3]},{index:1,log:-10,payoffs:[-3,2]},{index:2,log:0,payoffs:[9,2]},{index:3,log:0,payoffs:[3,2]}]
 let max=-Infinity
 for(const t of samples){if(t.log>max){m.rescale(Math.exp(max-t.log));max=t.log}m.add(t.payoffs,Math.exp(t.log-max))}
 const expected=pairedDifference(samples,samples,(_a,b)=>b[0]-b[1])
 const a=m.finish()[0][0]
 assert.ok(Math.abs(a.gap-expected.mean)<1e-10)
 assert.ok(Math.abs(a.margin-expected.margin)<1e-10)
})
const rows=():ActionEstimate[]=>[
 {...keys[0],ev:8,margin:10,effectiveSamples:400,paired:[{...keys[1],gap:2,margin:.8},{...keys[2],gap:8,margin:2}]},
 {...keys[1],ev:6,margin:10,effectiveSamples:400,paired:[{...keys[0],gap:-2,margin:.8},{...keys[2],gap:6,margin:2}]}
]
test('paired separation can resolve overlapping individual EVs; all alternatives must clear margin',()=>{
 const r=rows()
 assert.equal(recommendAction(r)?.action,'call')
 assert.equal(decisionFeedback(r,'raise',6)?.separated,true)
 r[0].paired![1].margin=9
 assert.equal(recommendAction(r),null)
 r[0].paired![1].margin=2
 r[0].effectiveSamples=199
 assert.equal(recommendAction(r),null)
})
test('virtual fold can win; unavailable or stale pair comparisons fail closed',()=>{
 const r=rows().map((v,i)=>({...v,ev:-v.ev,paired:[{...keys[2],gap:-v.ev,margin:1},{...keys[1-i],gap:i===0?-2:2,margin:1}]}))
 assert.equal(recommendAction(r)?.action,'fold')
 assert.equal(actionGap({action:'fold',risk:0,ev:0,margin:0,effectiveSamples:Infinity},r[0])?.gap,8)
 r[0].paired=[]
 assert.equal(recommendAction(r),null)
 const wrong=rows();wrong[0].paired![0].gap=3
 assert.equal(recommendAction(wrong),null)
})
