import type {ManualHand} from './manualHand.ts'
import type {Scenario} from './scenario.ts'
import {validChips} from './stacks.ts'
export function nextSessionConfig(hand:ManualHand,rebuy:number):{scenario:Scenario;added:number}{
 if(!hand.result)throw Error('Finish the current hand first')
 if(!validChips(rebuy))throw Error('Invalid rebuy amount')
 let added=0
 const seats=hand.scenario.seats.flatMap(s=>{
 const stack=hand.result!.players.find(p=>p.id===s.id)!.stack
 if(stack>0)return [{...s,stack}]
 if(s.id===hand.scenario.heroId)throw Error('Your stack is empty. Start a new session to buy in again.')
 if(rebuy===0)return []
 added+=rebuy
 return [{...s,stack:rebuy}]
 })
 if(seats.length<2)throw Error('No opponents remain. Start a new session.')
 const old=hand.scenario.seats,button=old.findIndex(s=>s.id===hand.scenario.dealerId)
 const dealerId=Array.from({length:old.length},(_,i)=>old[(button+i+1)%old.length].id).find(id=>seats.some(s=>s.id===id))!
 return {scenario:{...hand.scenario,seats,dealerId},added}
}
