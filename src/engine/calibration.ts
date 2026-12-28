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
export const targetMetrics=[['VPIP','vpip'],['PFR','pfr'],['3-bet','threeBet'],['Flop c-bet','flopCbet'],['Flop fold to c-bet','foldFlopCbet']] as const
export function fitProfile(config:Scenario,id:number,profile:BotProfile,style:BotStyle,count=250,seed=42,onProgress?:(fraction:number)=>void){
 const targets=profile.targets??{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45}
 const score=(row:ReturnType<typeof simulateProfile>)=>targetMetrics.reduce((sum,[key,target])=>{const c=row[key];return sum+(c?.opportunities? (100*c.hits/c.opportunities-targets[target])**2+400/Math.max(1,c.opportunities):10000)},0)
 let best={...profile,targets,weights:profile.weights??{preAgg:profile.aggression,preFold:profile.fold,threeBet:profile.aggression,flopAgg:profile.aggression,flopFold:profile.fold}}
 let bestScore=score(simulateProfile(config,id,best,style,count,seed)),done=1
 for(const step of [.3,.12])for(const key of ['preAgg','preFold','threeBet','flopAgg','flopFold'] as const){
 const base=best
 for(const direction of [-1,1]){
 const candidate={...base,weights:{...base.weights,[key]:Math.max(0,Math.min(1,base.weights[key]+step*direction))}}
 const loss=score(simulateProfile(config,id,candidate,style,count,seed))
 if(loss<bestScore){best=candidate;bestScore=loss}
 onProgress?.(++done/22)
 }
 }
 const holdout=simulateProfile(config,id,best,style,count*2,seed^0x9e3779b9)
 onProgress?.(1)
 return {profile:best,trainingError:Math.sqrt(bestScore/5),holdout}
}
export function wilson(hits:number,n:number){
 if(!n)return [0,1]
 const p=hits/n,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d,r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
 return [Math.max(0,c-r),Math.min(1,c+r)]
}
