import {forumHands,forumDecisions} from './forumCases.ts'
import {actorLegal,botStyles,type BotStyle} from './bots.ts'
import type {Action} from './betting.ts'
export const caseJournalKey='plometry.forum-journal.v1'
export type Confidence='Low'|'Medium'|'High'
export interface CaseAttempt {caseId:string;moveIndex:number;style:BotStyle;action:Action;confidence:Confidence|null;review:boolean;assisted:boolean;at:string}
const cases=new Map(forumHands.map(c=>[c.id,c]))
const decisions=new Map(forumHands.map(c=>[c.id,forumDecisions(c)]))
export function legalCaseAttempt(a:CaseAttempt){
 if(!a||typeof a.caseId!=='string'||!Number.isInteger(a.moveIndex)||!botStyles.includes(a.style)||![null,'Low','Medium','High'].includes(a.confidence)||typeof a.review!=='boolean'||typeof a.assisted!=='boolean'||typeof a.at!=='string'||!Number.isFinite(Date.parse(a.at)))return false
 const d=decisions.get(a.caseId)?.find(d=>d.index===a.moveIndex)
 if(!d)return false
 const legal=actorLegal(d.hand.betting)!
 return (legal.check?['check']:['fold','call']).concat(legal.max===null?[]:[legal.aggressive]).includes(a.action)
}
export function readCaseJournal(raw:string|null):CaseAttempt[]{
 try{const data=JSON.parse(raw??'null');if(data?.version===1&&Array.isArray(data.attempts))return data.attempts.filter(legalCaseAttempt).slice(-500).map((a:CaseAttempt)=>({caseId:a.caseId,moveIndex:a.moveIndex,style:a.style,action:a.action,confidence:a.confidence,review:a.review,assisted:a.assisted,at:a.at}))}catch{/* unavailable local data */}
 return []
}
export function appendCaseAttempt(rows:CaseAttempt[],a:CaseAttempt){
 if(!legalCaseAttempt(a))throw Error('Invalid case-study decision')
 return [...rows,a].slice(-500)
}
const spotKey=(a:CaseAttempt)=>a.caseId+':'+a.moveIndex
export function journalSummary(rows:CaseAttempt[]){
 const concepts=new Map<string,{attempts:number;unique:Set<string>;review:number;low:number;independent:number}>()
 const latest=new Map<string,CaseAttempt>(),styles=new Map<string,Set<BotStyle>>()
 for(const a of rows){
  const c=cases.get(a.caseId);if(!c)continue
  const r=concepts.get(c.topic)??{attempts:0,unique:new Set<string>(),review:0,low:0,independent:0}
  r.attempts++;r.unique.add(spotKey(a));r.review+=Number(a.review);r.low+=Number(a.confidence==='Low');r.independent+=Number(!a.assisted);concepts.set(c.topic,r)
  latest.set(spotKey(a),a);const used=styles.get(spotKey(a))??new Set<BotStyle>();used.add(a.style);styles.set(spotKey(a),used)
 }
 const queue=[...latest.values()].filter(a=>a.review||a.confidence==='Low').map(a=>{
  const used=styles.get(spotKey(a))!,priority=a.review?2:1
  // Deliberately contrast pressure and calling/sticky policies on retry,
  // then cycle to a previously untried opponent rather than repeat one.
  const preferred:BotStyle[]=a.style==='Aggressive'||a.style==='Loose-aggressive'||a.style==='Tight-aggressive'?['Loose-passive','Tight-passive','Passive','Balanced']:['Loose-aggressive','Tight-aggressive','Aggressive','Balanced']
  const nextStyle=[...preferred,...botStyles].find(s=>s!==a.style&&!used.has(s))??preferred[0]
  return {attempt:a,nextStyle,priority,concept:cases.get(a.caseId)!.topic,title:cases.get(a.caseId)!.title}
 }).sort((a,b)=>b.priority-a.priority||a.attempt.at.localeCompare(b.attempt.at))
 return {unique:latest.size,concepts:[...concepts].map(([concept,r])=>({concept,attempts:r.attempts,unique:r.unique.size,review:r.review,low:r.low,independent:r.independent})).sort((a,b)=>b.low-a.low||b.review-a.review||a.concept.localeCompare(b.concept)),queue}
}
