import test from 'node:test'
import assert from 'node:assert/strict'
import {createPosteriorProposal} from '../src/engine/posteriorProposal.ts'
test('unconditioned proposal is uniform and collision free',()=>{const sample=createPosteriorProposal({players:[['As','Ks','2d','3c'],[]],board:['Qs','Js','Ts']},{live:[[],[]],folded:[]},42);const {deal,log}=sample();assert.equal(log,0);assert.equal(new Set([...deal.players.flat(),...deal.board]).size,13)})
