import test from 'node:test'
import assert from 'node:assert/strict'
import {drawFeatures} from '../src/engine/posteriorRanges.ts'
test('direct flush draw requires two hole cards and two board cards',()=>{assert.equal(drawFeatures(['As','Ks','2d','3c'],['4s','5s','9h'],0).nutFlush,true);assert.equal(drawFeatures(['As','Kh','2d','3c'],['4s','5s','9h'],0).flush,false)})
test('river has no next-card draw',()=>assert.equal(drawFeatures(['As','Ks','2d','3c'],['4s','5s','9h','Td','Jc'],0).straightOuts,0))
