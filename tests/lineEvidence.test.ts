import test from 'node:test'
import assert from 'node:assert/strict'
import {lineEvidence} from '../src/engine/inference.ts'
import {botProfiles,type BotMove} from '../src/engine/bots.ts'
test('wet flop calls support draw narratives more than river calls',()=>{
 const flop:BotMove={id:2,action:'call',amount:5,street:'Flop',board:['9h','8h','2d']}
 const river:BotMove={...flop,street:'River',board:['9h','8h','2d','3c','4s']}
 assert.ok(lineEvidence([flop],botProfiles.Balanced)[0].draw>lineEvidence([river],botProfiles.Balanced)[0].draw)
 const timeline=lineEvidence([flop,river],botProfiles.Balanced)
 assert.equal(timeline.length,2)
 assert.ok(Math.abs(timeline[1].value+timeline[1].draw+timeline[1].bluff-3)<1e-9)
})
