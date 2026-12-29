import test from 'node:test'
import assert from 'node:assert/strict'
import {appendCaseAttempt,journalSummary,readCaseJournal,legalCaseAttempt,type CaseAttempt} from '../src/engine/caseJournal.ts'
import {forumHands,forumDecisions} from '../src/engine/forumCases.ts'
const h=forumHands.find(c=>c.id==='hu-full-house')!,d=forumDecisions(h).at(-1)!
const base:CaseAttempt={caseId:h.id,moveIndex:d.index,style:'Loose-aggressive',action:'call',confidence:'Low',review:false,assisted:false,at:'2026-12-29T14:00:00.000Z'}
test('journal saves legal action-time attempts, validates restored rows and caps retained attempts',()=>{
 assert.equal(legalCaseAttempt(base),true)
 assert.equal(legalCaseAttempt({...base,action:'check'}),false)
 assert.throws(()=>appendCaseAttempt([],{...base,caseId:'no-case'}))
 const data=JSON.stringify({version:1,attempts:[base,{...base,action:'check'},{...base,extra:'ignored'}]})
 assert.deepEqual(readCaseJournal(data),[base,base])
 assert.equal(appendCaseAttempt(Array(500).fill(base),base).length,500)
})
test('retry based on self-assessed difficulty, not outcome; alternate opponent, stable spot and clearing after high confidence',()=>{
 const a=journalSummary([base])
 assert.equal(a.unique,1);assert.equal(a.queue.length,1);assert.equal(a.queue[0].nextStyle,'Loose-passive')
 const retry:CaseAttempt={...base,style:a.queue[0].nextStyle,action:'fold',confidence:'High',assisted:true,at:'2026-12-29T14:10:00.000Z'}
 const b=journalSummary([base,retry])
 assert.equal(b.queue.length,0);assert.equal(b.concepts[0].attempts,2);assert.equal(b.concepts[0].low,1);assert.equal(b.concepts[0].independent,1)
 const c=journalSummary([base,{...retry,review:true}])
 assert.equal(c.queue.length,1);assert.notEqual(c.queue[0].nextStyle,base.style);assert.notEqual(c.queue[0].nextStyle,retry.style)
})
