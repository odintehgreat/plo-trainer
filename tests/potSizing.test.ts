import test from 'node:test'
import assert from 'node:assert/strict'
import {aggressiveSizePreview,potSizingPresets} from '../src/engine/potSizing.ts'
import {startBetting,playAction,type BettingState} from '../src/engine/betting.ts'
import {presetScenario} from '../src/engine/scenario.ts'
import {actorLegal} from '../src/engine/bots.ts'
const river:BettingState={street:'River',bigBlind:2,currentBet:20,lastRaise:20,dealerId:2,actorId:1,players:[{id:1,starting:100,remaining:90,street:0,total:10},{id:2,starting:100,remaining:70,street:20,total:30}]}
test('pot fractions are additional chips including the call, based on pot after calling',()=>{
 const p=potSizingPresets(river)
 assert.deepEqual(p.map(x=>x.amount),[40,40,50,60,80])
 assert.equal(p.at(-1)!.amount,actorLegal(river)!.max)
 for(const s of p)assert.doesNotThrow(()=>playAction(river,1,'raise',s.amount))
 const opening= startBetting(presetScenario())
 assert.deepEqual(potSizingPresets(opening).map(s=>s.amount),[3,3,3,4,5])
})
test('short-stack clamps and all-in opponent disables shortcuts',()=>{
 const capped=(remaining:number)=>({...river,players:[{...river.players[0],remaining,starting:remaining+10},river.players[1]]})
 assert.deepEqual(potSizingPresets(capped(45)).map(s=>s.amount),[40,40,45,45,45])
 assert.deepEqual(potSizingPresets(capped(25)).map(s=>s.amount),[25,25,25,25,25])
 const allin={...river,players:[river.players[0],{...river.players[1],remaining:0,starting:30}]}
 assert.deepEqual(potSizingPresets(allin),[])
 const bet={...river,currentBet:0,players:river.players.map(p=>({...p,street:0,actedAt:undefined}))}
 assert.deepEqual(potSizingPresets(bet).map(s=>s.amount),[2,13,20,27,40]) // opening minimum is one big blind
})

test('raise-to preview includes only the acting seat current-street contribution',()=>{
 const opening=startBetting(presetScenario())
 const before=structuredClone(opening)
 assert.deepEqual(aggressiveSizePreview(opening,5),{action:'raise',additional:5,streetTotal:6})
 assert.equal(aggressiveSizePreview(opening,6),null)
 assert.equal(aggressiveSizePreview(opening,3.5),null)
 assert.deepEqual(opening,before)
 assert.deepEqual(aggressiveSizePreview(river,50),{action:'raise',additional:50,streetTotal:50})
})
