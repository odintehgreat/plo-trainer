import type {ArchivedHand} from './sessionArchive.ts'
import {position} from './scenario.ts'
import {startBetting,advanceRound,playAction,streets,type Action,type BettingState,type Street} from './betting.ts'
import {actorLegal} from './bots.ts'
import {replayImported,type ImportedHand} from './handHistory.ts'

export type Count={hits:number;opportunities:number}
export type HudRow=Record<string,Count>
export const HUD_VERSION=2
export const addHud=(row:HudRow,key:string,hit:boolean)=>{const c=row[key]??={hits:0,opportunities:0};c.opportunities++;c.hits+=Number(hit)}
export function mergeHud(dst:HudRow,src:HudRow){for(const [key,c] of Object.entries(src)){const a=dst[key]??={hits:0,opportunities:0};a.hits+=c.hits;a.opportunities+=c.opportunities}}
export type HudDecision={state:BettingState;id:number;street:Street;action:Action;amount:number;call:number;canAggress:boolean}
type HudPlayer={id:number;position:string;folded:boolean;payout:number}
export type HudHand={players:HudPlayer[];boardLength:number;decisions:HudDecision[]}
const aggress=(m:HudDecision)=>m.action==='bet'||m.action==='raise'
function decision(state:BettingState,id:number,action:Action,amount:number):HudDecision{
 const legal=actorLegal(state)
 if(!legal||state.actorId!==id||action==='call'&&amount!==legal.call||(['fold','check'].includes(action)&&amount!==0))throw Error('Invalid public HUD decision')
 return {state,id,street:state.street,action,amount,call:legal.call,canAggress:legal.max!==null}
}
/** Rebuild the exact legal prefix, even for manual/legacy actions without bot
 * observations. No private holding or recorded policy probabilities are read. */
export function archivedHudHand({hand,history}:ArchivedHand):HudHand{
 if(!hand.result)throw Error('HUD requires a completed hand')
 let state=startBetting({...hand.scenario,seats:hand.scenario.seats.map(s=>({...s,stack:hand.betting.players.find(p=>p.id===s.id)!.starting,cards:Array(4).fill(null)}))})
 const decisions:HudDecision[]=[]
 for(const m of history){
  while(state.street!==m.street){
   if(streets.indexOf(state.street)>=streets.indexOf(m.street as Street))throw Error('Invalid HUD street sequence')
   state=advanceRound(state)
  }
  decisions.push(decision(state,m.id,m.action,m.amount));state=playAction(state,m.id,m.action,m.amount)
 }
 while(state.street!==hand.betting.street){
  if(streets.indexOf(state.street)>=streets.indexOf(hand.betting.street))throw Error('Invalid HUD final street')
  state=advanceRound(state)
 }
 if(state.actorId!==null||state.players.some(p=>{const q=hand.betting.players.find(x=>x.id===p.id);return !q||q.total!==p.total||!!q.folded!==!!p.folded}))throw Error('Incomplete HUD history')
 return {decisions,boardLength:hand.scenario.board.filter(Boolean).length,players:state.players.map(p=>({id:p.id,position:position(hand.scenario,p.id),folded:!!p.folded,payout:hand.result!.players.find(q=>q.id===p.id)!.payout}))}
}
export function importedHudHand(h:ImportedHand):HudHand{
 const decisions:HudDecision[]=[]
 const final=replayImported(h,(state,m)=>decisions.push(decision(state,m.seat,m.action,m.amount)))
 return {decisions,boardLength:h.board.length,players:h.players.map(p=>({id:p.seat,position:p.position,folded:!!final.players.find(q=>q.id===p.seat)!.folded,payout:p.payout}))}
}
const blind=(pos:string)=>['BB','SB','BTN/SB'].includes(pos)
const steal=(pos:string)=>['CO','BTN','SB','BTN/SB'].includes(pos)
const splitResponse=(row:HudRow,label:string,m:HudDecision)=>{for(const a of ['fold','call','raise'])addHud(row,label.replace('{action}',a),m.action===a)}
/** One shared opportunity ledger for imported hands and actual simulated play.
 * All metric names map to explicit counts. Hand/line stats use one qualifying
 * opportunity per seat per street/hand; general decision rates count events. */
export function measureHud(h:HudHand){
 const rows:Record<number,HudRow>=Object.fromEntries(h.players.map(p=>[p.id,{}]))
 const pre=h.decisions.filter(m=>m.street==='Preflop'),seen=new Set<string>()
 const once=(id:number,key:string,hit:boolean)=>{const k=id+':'+key;if(!seen.has(k)){seen.add(k);addHud(rows[id],key,hit)}}
 const onceResponse=(id:number,label:string,m:HudDecision)=>{const k=id+':'+label;if(!seen.has(k)){seen.add(k);splitResponse(rows[id],label,m)}}
 for(const p of h.players){
  const own=pre.filter(m=>m.id===p.id),row=rows[p.id]
  addHud(row,'VPIP',own.some(m=>aggress(m)||m.action==='call'&&m.amount>0))
  addHud(row,'PFR',own.some(aggress))
  const sawFlop=h.boardLength>=3&&!own.some(m=>m.action==='fold'),showdown=sawFlop&&!p.folded&&h.players.filter(q=>!q.folded).length>1
  if(sawFlop){addHud(row,'WTSD',showdown);addHud(row,'WWSF',p.payout>0)}
  if(showdown)addHud(row,'W$SD',p.payout>0)
 }
 let raises=0,limped=false,opener:number|undefined,threeBettor:number|undefined,stealer:number|undefined,stealCalled=false
 const voluntarily=new Set<number>()
 for(const m of pre){
  const pos=h.players.find(p=>p.id===m.id)!.position
  if(raises===0&&!limped&&m.canAggress){
   once(m.id,'RFI',aggress(m))
   if(steal(pos))once(m.id,'Steal',aggress(m))
  }
  if(raises===0&&m.call>0&&!voluntarily.has(m.id))once(m.id,'Limp',m.action==='call')
  if(raises===1&&m.call>0){
   if(m.canAggress)once(m.id,'3-bet',aggress(m))
   if(!voluntarily.has(m.id)&&!blind(pos))once(m.id,'Cold call',m.action==='call')
   if(stealer!==undefined&&!stealCalled&&m.id!==stealer&&blind(pos))onceResponse(m.id,'{action} to steal',m)
  }
  if(raises===2&&m.call>0){
   if(m.canAggress)once(m.id,'4-bet',aggress(m))
   if(m.id===opener)onceResponse(m.id,'{action} to 3-bet',m)
  }
  if(raises===3&&m.call>0&&m.id===threeBettor)onceResponse(m.id,'{action} to 4-bet',m)
  if(aggress(m)){
   if(raises===0){opener=m.id;if(!limped&&steal(pos))stealer=m.id}
   if(raises===1)threeBettor=m.id
   raises++
  }
  if(raises===0&&m.action==='call')limped=true
  if(raises===1&&m.action==='call')stealCalled=true
  if(aggress(m)||m.action==='call')voluntarily.add(m.id)
 }
 const preAggressor=pre.filter(aggress).at(-1)?.id
 let chain=preAggressor,previousAggressor=preAggressor,flopCheckedThrough=false
 for(const street of ['Flop','Turn','River'] as const){
  const line=h.decisions.filter(m=>m.street===street)
  const prefix=street+' ',checked=new Set<number>(),acted=new Set<number>()
  let firstBet:HudDecision|undefined,cbet:HudDecision|undefined,reRaised=false
  for(const m of line){
   const row=rows[m.id],ag=aggress(m)
   // PT-style AFq excludes checks. Also retain all-action aggression rate.
   if(m.action!=='check')addHud(row,prefix+'AFq',ag)
   addHud(row,prefix+'Aggressive action',ag)
   if(m.call>0){
    for(const a of ['Fold','Call','Raise'])addHud(row,prefix+a+' facing wager',m.action===a.toLowerCase())
    if(m.canAggress)addHud(row,prefix+'Raise when legal',ag)
    if(checked.has(m.id)&&m.canAggress)once(m.id,prefix+'check-raise',ag)
    if(cbet&&!reRaised&&m.id!==cbet.id)onceResponse(m.id,prefix+'{action} to c-bet',m)
   }else if(m.canAggress){
    addHud(row,prefix+'Bet when free',ag)
    if(!firstBet&&m.id===chain)once(m.id,prefix+'c-bet',ag)
    if(!firstBet&&m.id===previousAggressor)once(m.id,prefix+'initiative bet',ag)
    if(!firstBet&&previousAggressor!==undefined&&previousAggressor!==m.id&&!acted.has(previousAggressor)&&m.state.players.some(p=>p.id===previousAggressor&&!p.folded&&p.remaining>0))once(m.id,prefix+'donk bet',ag)
    if(street==='Turn'&&flopCheckedThrough&&!firstBet&&preAggressor!==undefined){
     if(m.id===preAggressor)once(m.id,'Turn delayed c-bet',ag)
     else if(!acted.has(preAggressor)&&m.state.players.some(p=>p.id===preAggressor&&!p.folded&&p.remaining>0))once(m.id,'Turn probe bet',ag)
    }
   }
   if(ag){
    if(!firstBet){firstBet=m;if(m.id===chain)cbet=m}
    else reRaised=true
   }
   if(m.action==='check')checked.add(m.id)
   acted.add(m.id)
  }
  if(street==='Flop')flopCheckedThrough=line.length>0&&!firstBet
  chain=cbet&&!reRaised?cbet.id:undefined
  previousAggressor=line.filter(aggress).at(-1)?.id
 }
 return rows
}
/** Invalid legacy/incomplete archives are omitted, not assigned invented
 * opportunities. Audits call archivedHudHand directly and fail loudly. */
export function hudStatsReport(hands:ArchivedHand[],filterPosition?:string){
 const rows:Record<number,HudRow>={};let skipped=0,completed=0
 for(const a of hands){
  if(!a.hand.result)continue
  try{
   const h=archivedHudHand(a),measured=measureHud(h);completed++
   for(const p of h.players)if(!filterPosition||p.position===filterPosition)mergeHud(rows[p.id]??={},measured[p.id])
  }catch{skipped++}
 }
 return {rows,completed,skipped}
}
export function hudStats(hands:ArchivedHand[],filterPosition?:string){return hudStatsReport(hands,filterPosition).rows}
/** Ratio, not a percentage. AFq counts fold/call/aggression, but AF uses
 * only calls in the denominator; no calls means undefined (or unbounded). */
export function aggressionFactor(row:HudRow,street:Street){
 const ag=row[street+' AFq']?.hits??0,calls=row[street+' Call facing wager']?.hits??0
 return calls?ag/calls:null
}
