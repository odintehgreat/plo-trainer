import type {ManualHand} from './manualHand.ts'
import type {Checkpoint} from './counterfactual.ts'
import type {BotMove,BotStyle,BotOverrides} from './bots.ts'
export interface ArchivedHand {number:number;hand:ManualHand;history:BotMove[];checkpoints:Checkpoint[]}
export interface SavedSession {version:1;hand:ManualHand;history:BotMove[];checkpoints:Checkpoint[];archive:ArchivedHand[];cursor:number;seed:number;number:number;added:number;style:BotStyle;overrides:BotOverrides;manual:boolean;continuous:boolean;rebuy:number;autoDeal?:boolean}
export const sessionKey='plometry.practice.v1'
export function parseSession(raw:string|null):SavedSession|null{
 try{
 const s=JSON.parse(raw??'null') as SavedSession|null
 if(!s||s.version!==1||!s.hand?.scenario?.seats?.length||!s.hand.betting?.players?.length||!Number.isInteger(s.cursor)||s.cursor<0||s.cursor>4294967295||!Array.isArray(s.history)||!Array.isArray(s.checkpoints)||!Array.isArray(s.archive))return null
 return s
 }catch{return null}
}
export function sessionStats(hands:ArchivedHand[]){
 const bySeat:Record<number,{hands:number;net:number}>={}
 for(const {hand} of hands){
 if(!hand.result)continue
 for(const p of hand.result.players){
 const entry=bySeat[p.id]??={hands:0,net:0}
 entry.hands++;entry.net+=p.stack-hand.betting.players.find(q=>q.id===p.id)!.starting
 }
 }
 return bySeat
}
