/** Synthetic plumbing benchmark, never a real history corpus. */
import {playLeagueHand} from '../src/engine/opponentLeague.ts'
import {botProfiles,type BotStyle} from '../src/engine/bots.ts'
import {position} from '../src/engine/scenario.ts'
import {pot,type Street} from '../src/engine/betting.ts'
import type {CardCode} from '../src/engine/cards.ts'
import type {ImportedHand} from '../src/engine/handHistory.ts'
import {evaluateEmpirical} from '../src/engine/empiricalFit.ts'
const count=Number(process.argv[2]??600),samples=Number(process.argv[3]??24)
if(!Number.isInteger(count)||count<20||count>1000)throw Error('20–1,000 synthetic hands')
const hu:BotStyle[]=['Tight-passive','Loose-aggressive'],six:BotStyle[]=['Balanced','Tight-aggressive','Loose-aggressive','Passive','Loose-passive','Tight-passive']
const code=(n:number)=>n.toString(36).padStart(7,'0')
const hands:ImportedHand[]=Array.from({length:count},(_,i)=>{
 const tableSize=i%2===0?2:6,lineup=tableSize===2?hu:six,stackBB=i%4<2?25:100
 const {hand,history}=playLeagueHand({tableSize,stackBB,hands:count,seed:365771},lineup.map(s=>botProfiles[s]),i)
 return {id:'PS-'+code(1)+'-'+code(i+1),source:'PokerStars',playedAt:new Date(Date.UTC(2026,0,1)+i*60_000).toISOString(),blinds:hand.scenario.blinds!,button:hand.scenario.dealerId,players:hand.betting.players.map((p,j)=>({seat:p.id,alias:'P-'+code(1)+'-'+code(tableSize*10+j),position:position(hand.scenario,p.id),stack:p.starting,payout:hand.result!.players.find(q=>q.id===p.id)!.payout})),board:hand.scenario.board.filter((c):c is CardCode=>c!==null),moves:history.map(m=>{
  const ctx=m.observation!.context
  // All flexible and fixed legal sizing bounds must be derived for each
  // action, not only actions that actually bet. Replay below recomputes them.
  return {seat:m.id,street:m.street as Street,action:m.action,amount:m.amount,potBefore:m.potBefore!,call:ctx.call,canRaise:ctx.canAggress,price:ctx.eligiblePrice??ctx.riverPrice??0,opponents:ctx.strategy!.opponents,min:null,max:null}
 }),pot:pot(hand.betting),rake:0}
})
// Public replay of the generated action sequence, with exact legal bounds even
// when the simulated player chose a passive action.
import {startBetting,advanceRound,playAction} from '../src/engine/betting.ts'
import {actorLegal} from '../src/engine/bots.ts'
import {riverCallPrice} from '../src/engine/riverPolicy.ts'
for(const h of hands){
 let state=startBetting({heroId:h.button,dealerId:h.button,blinds:h.blinds,board:Array(5).fill(null),seats:h.players.map(p=>({id:p.seat,stack:p.stack,cards:Array(4).fill(null)}))})
 for(const m of h.moves){while(state.street!==m.street)state=advanceRound(state);const legal=actorLegal(state)!;m.min=legal.min;m.max=legal.max;m.price=riverCallPrice(state,legal.call);state=playAction(state,m.seat,m.action,m.amount)}
}
const report=evaluateEmpirical(hands,.7,samples)
const {predictions,trainingIds,holdoutIds,...summary}=report
void predictions;void trainingIds;void holdoutIds
console.log(JSON.stringify({synthetic:true,seed:365771,...summary},null,2))
