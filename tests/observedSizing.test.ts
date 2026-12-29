import test from 'node:test'
import assert from 'node:assert/strict'
import {observedSizing,meanSizing,sizingPosition} from '../src/engine/sizingStats.ts'
import {botMove,profileFor,type BotMove} from '../src/engine/bots.ts'
import {actionThresholds,sizingChoices,sizingProbability} from '../src/engine/actionPolicy.ts'
import {parseSession} from '../src/engine/sessionArchive.ts'
import {position,presetScenario} from '../src/engine/scenario.ts'
import {startBetting} from '../src/engine/betting.ts'
import {cappedCallSession} from './fixtures/cappedCall.ts'
import {multiwayShowdown} from './fixtures/multiwayShowdown.ts'

test('sizing stats use legal bounds, not pot size or raw chips, and separate fixed and unknown actions',()=>{
 const move:BotMove={id:2,action:'raise',street:'Preflop',amount:15,sizing:{min:10,max:20}}
 const legacy:BotMove={id:2,action:'bet',street:'Flop',amount:50,observation:{action:'bet',board:[],context:{check:true,call:0,canAggress:true,aggressive:'bet',pot:50,sizing:{min:2,max:50,amount:50}},profile:{aggression:.2,fold:.3}}}
 const history=[move,legacy,{...move,amount:10},{...move,amount:12,sizing:{min:12,max:12}},{...move,sizing:undefined},{...move,amount:21},{...move,action:'call' as const},{...move,id:3,amount:20}]
 const {completed,session}=multiwayShowdown()
 const archived={number:1,hand:completed,history,checkpoints:[]}
 const rows=observedSizing([archived,{...archived,hand:session.hand}])
 assert.deepEqual(rows[2].All,{flexible:3,fixed:1,unknown:2,positionSum:1.5})
 assert.equal(meanSizing(rows[2].All),.5)
 assert.equal(meanSizing(rows[2].Preflop),.25)
 assert.equal(meanSizing(rows[2].Flop),1)
 assert.equal(meanSizing(rows[2].River),null)
 assert.equal(meanSizing(rows[3].All),1)
 assert.equal(observedSizing([archived],position(completed.scenario,2))[3],undefined)
 assert.equal(sizingPosition({...move,action:'call'}),null)
 assert.equal(sizingPosition({...move,amount:NaN})?.kind,'unknown')
})

test('saved sizing overrides round-trip without rewriting previous bot evidence or legacy profiles',()=>{
 const s=cappedCallSession()
 const profile={aggression:.3,fold:.4,sizingBias:.75,weights:{preAgg:.3,preFold:.4,threeBet:.25,flopAgg:.3,flopFold:.4}}
 s.overrides={2:profile,3:{aggression:.2,fold:.5}}
 const old:BotMove={id:2,street:'Flop',action:'bet',amount:2,observation:{action:'bet',board:[],context:{check:true,call:0,pot:4,canAggress:true,aggressive:'bet',sizing:{min:2,max:4,amount:2}},profile:{aggression:.3,fold:.4,sizingBias:-.5}}}
 s.history=[old]
 const restored=parseSession(JSON.stringify(s))!
 assert.deepEqual(restored.overrides,s.overrides)
 assert.deepEqual(restored.history,s.history)
 assert.equal(profileFor(restored.style,restored.overrides,2).sizingBias,.75)
 assert.equal(profileFor(restored.style,restored.overrides,3).sizingBias,undefined)
 assert.equal(profileFor(restored.style,restored.overrides,4).sizingBias,undefined)
})

test('configured preference reaches the actual bot sampler and likelihood while immediate aggression is unchanged',()=>{
 const base={aggression:.8,fold:.3},small={...base,sizingBias:-1},large={...base,sizingBias:1}
 const ctx={check:false,call:3,pot:10,canAggress:true,aggressive:'raise' as const}
 assert.deepEqual(actionThresholds(ctx,small,.8),actionThresholds(ctx,large,.8))
 assert.ok(sizingChoices(2,20,.8,large).weights[2]>sizingChoices(2,20,.8,small).weights[2])
 assert.ok(sizingProbability(2,20,20,.8,large)>sizingProbability(2,20,20,.8,small))
 const first=startBetting(presetScenario())
 const rng=()=>{const v=[0,.9,.5];return ()=>v.shift()!}
 const a=botMove(first,'Balanced',rng(),.8,small),b=botMove(first,'Balanced',rng(),.8,large)
 assert.equal(a.action,'raise');assert.equal(b.action,'raise')
 assert.ok(b.amount>a.amount)
 assert.equal(b.observation!.profile.sizingBias,1)
})
