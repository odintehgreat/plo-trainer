import {useState,type ReactNode} from 'react'
import {actorLegal} from '../engine/bots'
import type {ManualHand} from '../engine/manualHand'
export function DecisionQuiz({hand,amount,children,onCommit}:{hand:ManualHand;amount:number;children:ReactNode;onCommit?:(prediction:{choice:string;reason:string})=>void}){
 const [choice,setChoice]=useState('')
 const [reason,setReason]=useState('')
 const [commit,setCommit]=useState<{choice:string;reason:string}|null>(null)
 const legal=actorLegal(hand.betting)
 if(!legal)return null
 const options=['Fold',legal.check?'Check':'Call '+legal.call,...(legal.min!==null&&legal.max!==null?[legal.aggressive+' '+legal.min+' (minimum)',legal.aggressive+' '+legal.max+' (maximum)',...(Number.isSafeInteger(amount)&&amount>legal.min&&amount<legal.max?[legal.aggressive+' '+amount]:[])]:[])]
 return <section className="decision-quiz"><h4>Think before seeing the coach</h4>{commit?<><p><strong>Your prediction:</strong> {commit.choice}</p><p>{commit.reason}</p><p>Compare your reasoning with the model below, then use the table controls to play your actual action. You may change your mind.</p>{children}</>:<><p>What would you do, and what do you think your opponent's line represents?</p><fieldset><legend>Candidate action</legend>{options.map(o=><label key={o}><input type="radio" name="quiz-choice" checked={choice===o} onChange={()=>setChoice(o)}/>{o}</label>)}</fieldset><label>Reasoning<textarea rows={3} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Equity, position, opponent range, sizing…"/></label><button type="button" disabled={!options.includes(choice)||!reason.trim()} onClick={()=>{const prediction={choice,reason:reason.trim()};setCommit(prediction);onCommit?.(prediction)}}>Commit prediction and reveal coach</button></>}</section>
}
