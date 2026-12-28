import {clearCards,randomizeHands,dealNextStreet,type Scenario} from './scenario.ts'
import {startBetting,advanceRound,playAction,type Action,type BettingState} from './betting.ts'
import {settleHand} from './settlement.ts'
export interface ManualHand {scenario:Scenario;betting:BettingState;result?:ReturnType<typeof settleHand>}
export function beginHand(config:Scenario,random=Math.random):ManualHand{
 if(config.seats.some(s=>(s.stack??200)<=0))throw Error('All seats need positive starting stacks')
 const scenario=randomizeHands({...clearCards(config),seats:config.seats.map(s=>({...s,cards:[null,null,null,null],range:undefined}))},undefined,random)
 return progress({scenario,betting:startBetting(scenario)},random)
}
function progress(hand:ManualHand,random:()=>number):ManualHand{
 let {scenario,betting}=hand
 while(betting.actorId===null){
 if(betting.players.filter(p=>!p.folded).length===1||betting.street==='River')return {scenario,betting,result:settleHand(betting,scenario)}
 betting=advanceRound(betting)
 scenario=dealNextStreet(scenario,random)
 }
 return {scenario,betting}
}
export function actHand(hand:ManualHand,id:number,action:Action,amount=0,random=Math.random):ManualHand{
 if(hand.result)throw Error('Hand already finished')
 return progress({...hand,betting:playAction(hand.betting,id,action,amount)},random)
}
