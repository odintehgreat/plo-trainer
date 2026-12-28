import type {ArchivedHand} from './sessionArchive.ts'
import {position} from './scenario.ts'
export type Count={hits:number;opportunities:number}
export type HudRow=Record<string,Count>
export function hudStats(hands:ArchivedHand[],filterPosition?:string){
 const rows:Record<number,HudRow>={}
 const add=(row:HudRow,key:string,hit:boolean)=>{const c=row[key]??={hits:0,opportunities:0};c.opportunities++;if(hit)c.hits++}
 for(const {hand,history} of hands){
 if(!hand.result)continue
 for(const p of hand.betting.players){
 if(filterPosition&&position(hand.scenario,p.id)!==filterPosition)continue
 const row=rows[p.id]??={},pre=history.filter(m=>m.street==='Preflop'),own=pre.filter(m=>m.id===p.id)
 const aggressive=(m:typeof history[number])=>m.action==='raise'||m.action==='bet'
 add(row,'VPIP',own.some(m=>aggressive(m)||m.action==='call'&&m.amount>0))
 add(row,'PFR',own.some(aggressive))
 const sawFlop=hand.scenario.board.filter(Boolean).length>=3&&!own.some(m=>m.action==='fold')
 const showdown=sawFlop&&!p.folded&&hand.betting.players.filter(q=>!q.folded).length>1
 const won=hand.result.players.find(q=>q.id===p.id)!.payout>0
 if(sawFlop){add(row,'WTSD',showdown);add(row,'WWSF',won)}
 if(showdown)add(row,'W$SD',won)
 let initiative=pre.filter(aggressive).at(-1)?.id
 for(const street of ['Flop','Turn','River']){
 const line=history.filter(m=>m.street===street)
 const firstBet=line.findIndex(aggressive)
 const opportunity=line.findIndex((m,i)=>m.id===initiative&&(firstBet<0||i<=firstBet)&&(m.action==='check'||m.action==='bet')&&(m.observation?.context.canAggress??true))
 const cbet=opportunity>=0&&line[opportunity].action==='bet'
 if(initiative===p.id&&opportunity>=0)add(row,street+' c-bet',cbet)
 if(cbet){
 const response=line.slice(opportunity+1)
 const raiseIndex=response.findIndex(aggressive)
 const reply=response.find((m,i)=>m.id===p.id&&(raiseIndex<0||i<=raiseIndex)&&['fold','call','raise'].includes(m.action))
 if(reply)for(const action of ['fold','call','raise'])add(row,street+' '+action+' to c-bet',reply.action===action)
 }
 if(!cbet||line.slice(opportunity+1).some(aggressive))initiative=undefined
 }
 for(const street of ['Flop','Turn','River']){
 const moves=history.filter(m=>m.street===street)
 for(const m of moves.filter(m=>m.id===p.id)){
 add(row,street+' AFq',aggressive(m))
 if(m.action==='call'||m.action==='fold'||m.action==='raise'){
 add(row,street+' Fold facing wager',m.action==='fold')
 }
 }
 }
 // Count first eligible opportunity per hand; legal aggression is known only for recorded bots.
 let raises=0,limped=false,three=false,rfi=false
 for(const m of pre){
 if(m.id===p.id&&m.observation?.context.canAggress){
 if(raises===0&&!limped&&!rfi){add(row,'RFI',aggressive(m));rfi=true}
 if(raises===1&&!three){add(row,'3-bet',aggressive(m));three=true}
 }
 if(aggressive(m))raises++
 if(m.action==='call'&&raises===0)limped=true
 }
 }
 }
 return rows
}
