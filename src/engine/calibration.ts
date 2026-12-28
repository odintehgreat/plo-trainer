import {beginHand,actHand} from './manualHand.ts'
import {botMove,ownStrength,type BotProfile,type BotStyle,type BotMove,profileFor} from './bots.ts'
import {seededRandom} from './partialEquity.ts'
import {hudStats} from './hudStats.ts'
import type {Scenario} from './scenario.ts'
import type {ArchivedHand} from './sessionArchive.ts'
export function simulateProfile(config:Scenario,id:number,profile:BotProfile,style:BotStyle,count:number,seed:number){
 if(!Number.isInteger(count)||count<1||count>10000)throw Error('Use 1–10000 hands')
 const random=seededRandom(seed),hands:ArchivedHand[]=[]
 for(let i=0;i<count;i++){
 let hand=beginHand({...config,dealerId:config.seats[i%config.seats.length].id},random)
 const history:BotMove[]=[]
 for(let step=0;!hand.result&&step<1000;step++){
 const actor=hand.betting.actorId!
 const move=botMove(hand.betting,style,random,ownStrength(hand,actor),actor===id?profile:profileFor(style,{},actor))
 history.push(move);hand=actHand(hand,actor,move.action,move.amount,random)
 }
 if(!hand.result)throw Error('Simulation exceeded action limit')
 hands.push({number:i+1,hand,history,checkpoints:[]})
 }
 return hudStats(hands)[id]??{}
}
export function fitProfile(config:Scenario,id:number,profile:BotProfile,style:BotStyle,count=250,seed=42){
 const targets=profile.targets??{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45}
 const score=(row:ReturnType<typeof simulateProfile>)=>['VPIP','PFR'].reduce((sum,key)=>{const c=row[key];return sum+(100*(c?.hits??0)/Math.max(1,c?.opportunities??0)-targets[key==='VPIP'?'vpip':'pfr'])**2},0)
 let best=profile,bestScore=Infinity
 for(const aggression of [.05,.15,.3,.5,.75])for(const fold of [.15,.35,.55,.75,.95]){
 const candidate={...profile,targets,aggression,fold},loss=score(simulateProfile(config,id,candidate,style,count,seed))
 if(loss<bestScore){best=candidate;bestScore=loss}
 }
 return {profile:best,trainingError:Math.sqrt(bestScore/2),holdout:simulateProfile(config,id,best,style,count*2,seed^0x9e3779b9)}
}
