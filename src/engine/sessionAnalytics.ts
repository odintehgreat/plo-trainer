import type {ArchivedHand} from './sessionArchive.ts'
import {position} from './scenario.ts'
export function sessionAnalytics(hands:ArchivedHand[]){
 let net=0,vpip=0,pfr=0,aggressive=0,calls=0
 const points:{number:number;net:number}[]=[],positions:Record<string,{hands:number;net:number}>={}
 for(const {number,hand,history} of hands){
 if(!hand.result)continue
 const id=hand.scenario.heroId,delta=hand.result.players.find(p=>p.id===id)!.stack-hand.betting.players.find(p=>p.id===id)!.starting
 net+=delta;points.push({number,net})
 const moves=history.filter(m=>m.id===id),pre=moves.filter(m=>m.street==='Preflop')
 const raises=(m:typeof moves[number])=>m.action==='bet'||m.action==='raise'
 if(pre.some(m=>raises(m)||m.action==='call'&&m.amount>0))vpip++
 if(pre.some(raises))pfr++
 aggressive+=moves.filter(m=>m.street!=='Preflop'&&raises(m)).length
 calls+=moves.filter(m=>m.street!=='Preflop'&&m.action==='call').length
 const pos=position(hand.scenario,id),row=positions[pos]??={hands:0,net:0};row.hands++;row.net+=delta
 }
 return {points,positions,net,vpip,pfr,aggressive,calls,hands:points.length}
}
