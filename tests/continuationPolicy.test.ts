import test from 'node:test'
import assert from 'node:assert/strict'
import {continuationMove} from '../src/engine/continuationPolicy.ts'
import {legalActions,type BettingState} from '../src/engine/betting.ts'
const state:BettingState={street:'River',bigBlind:2,currentBet:20,lastRaise:20,dealerId:2,actorId:1,players:[{id:1,starting:100,remaining:90,street:0,total:10},{id:2,starting:100,remaining:70,street:20,total:30}]}
test('weak expensive continuation folds and strong continuation is legal',()=>{const board=['2s','3h','4d','9c','Ts'] as const;assert.equal(continuationMove(state,['Kh','Qh','Jd','8c'],[...board],.1).action,'fold');const move=continuationMove(state,['As','5h','Kd','Qc'],[...board],.9);const legal=legalActions(state,1)!;assert.equal(move.action,'raise');assert.ok(move.amount>=legal.min!&&move.amount<=legal.max!)})
