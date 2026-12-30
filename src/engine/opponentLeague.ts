import {REG_POLICY_VERSION} from './regPolicy.ts'
import {PREFLOP_POLICY_VERSION} from './preflopPolicy.ts'
import {botMoveForHand,type BotMove,type BotProfile,type BotOverrides} from './bots.ts'
import {beginHand,actHand} from './manualHand.ts'
import {seededRandom} from './partialEquity.ts'
import {archivedHudHand,measureHud,mergeHud,HUD_VERSION,type HudRow} from './hudStats.ts'
import {auditDecision} from './profileAudit.ts'
import {preflopHolding} from './preflopPolicy.ts'
import {postflopHolding} from './postflopHolding.ts'
import {position,type Scenario} from './scenario.ts'
import type {CardCode} from './cards.ts'
import type {ArchivedHand} from './sessionArchive.ts'

export interface LeagueConfig {tableSize:number;stackBB:number;hands:number;seed:number;rake?:{fraction:number;capBB:number}}
export interface Moments {n:number;sum:number;squares:number}
const moments=():Moments=>({n:0,sum:0,squares:0})
function add(row:Moments,x:number){row.n++;row.sum+=x;row.squares+=x*x}
export function summarize(row:Moments){
 const mean=row.n?row.sum/row.n:0,se=row.n>1?Math.sqrt(Math.max(0,(row.squares-row.sum*mean)/(row.n-1))/row.n):null
 return {hands:row.n,netBB:row.sum,bbPer100:mean*100,standardErrorBB100:se===null?null:100*se,interval95:se===null?null:[100*(mean-1.96*se),100*(mean+1.96*se)]}
}
const count=(r:HudRow,k:string,hit:boolean)=>{const c=r[k]??={hits:0,opportunities:0};c.opportunities++;c.hits+=Number(hit)}
export function leagueHandSeed(seed:number,i:number){return (seed+Math.imul(i+1,0x9e3779b9))>>>0}
export function leagueScenario(c:LeagueConfig,i:number):Scenario{
 return {heroId:1,dealerId:i%c.tableSize+1,blinds:{small:50,big:100},board:Array(5).fill(null),seats:Array.from({length:c.tableSize},(_,i)=>({id:i+1,stack:c.stackBB*100,cards:Array(4).fill(null)}))}
}
function verify(c:LeagueConfig){
 if(!Number.isInteger(c.tableSize)||c.tableSize<2||c.tableSize>10||!Number.isInteger(c.stackBB)||c.stackBB<2||c.stackBB>1000||!Number.isInteger(c.hands)||c.hands<c.tableSize||c.hands%c.tableSize!==0||c.hands>100000||!Number.isInteger(c.seed))throw Error('Invalid league configuration')
 if(c.rake&&(!Number.isFinite(c.rake.fraction)||c.rake.fraction<0||c.rake.fraction>1||!Number.isFinite(c.rake.capBB)||c.rake.capBB<0))throw Error('Invalid rake')
}
/** League rake is an accounting-only experiment: no flop, no drop. Allocate
 * the capped fee proportionately to gross payouts; action policy is unchanged. */
export function leagueReturns(hand:ArchivedHand['hand'],rake?:LeagueConfig['rake']){
 const result=hand.result!,gross=result.players.reduce((n,p)=>n+p.payout,0)
 const fee=rake&&hand.scenario.board.filter(Boolean).length>=3?Math.min(Math.floor(gross*rake.fraction),Math.round(rake.capBB*hand.betting.bigBlind)):0
 const returns=result.players.map(p=>({id:p.id,netBB:(p.stack-hand.betting.players.find(q=>q.id===p.id)!.starting-(gross?fee*p.payout/gross:0))/hand.betting.bigBlind}))
 return {returns,rakeBB:fee/hand.betting.bigBlind}
}
/** Focal seat vs an explicit lineup of n-1 opponents. Independent board/deal
 * stream and per-seat action streams make same-seed baseline/candidate
 * pairs directly comparable without exposing future cards. */
export function playLeagueHand(c:LeagueConfig,lineup:readonly BotProfile[],i:number):ArchivedHand{
 const seed=leagueHandSeed(c.seed,i),deal=seededRandom(seed),randoms=lineup.map((_,j)=>seededRandom((seed^Math.imul(j+1,0x85ebca6b))>>>0))
 const scenario=leagueScenario(c,i),overrides:BotOverrides=Object.fromEntries(lineup.map((p,j)=>[j+1,p]))
 let hand=beginHand(scenario,deal)
 const history:BotMove[]=[]
 for(let k=0;!hand.result&&k<1000;k++){
  const actor=hand.betting.actorId!,move=botMoveForHand(hand,'Balanced',randoms[actor-1],overrides[actor],overrides)
  history.push(move);hand=actHand(hand,actor,move.action,move.amount,deal)
 }
 if(!hand.result)throw Error('League hand failed to settle')
 return {number:i+1,hand,history,checkpoints:[]}
}
export function runLeagueMatch(c:LeagueConfig,focal:BotProfile,opponents:readonly BotProfile[]){
 verify(c)
 if(opponents.length!==c.tableSize-1)throw Error('Supply one policy per opposing seat')
 const byPosition:Record<string,Moments>={},byStart:Record<string,Moments>={},byExit:Record<string,Moments>={},decisions:HudRow={},hud:HudRow={},hudByPosition:Record<string,HudRow>={},contextual:Record<string,HudRow>={},returns:number[]=[]
 let totalRakeBB=0,largeLosses=0,largeWins=0
 for(let i=0;i<c.hands;i++){
  const focalIndex=i%c.tableSize,focus=focalIndex+1,dealIndex=Math.floor(i/c.tableSize)
  const lineup=Array.from({length:c.tableSize},(_,j)=>j===focalIndex?focal:opponents[(j-focalIndex+c.tableSize)%c.tableSize-1])
  const archived=playLeagueHand(c,lineup,dealIndex),{hand,history}=archived
  const result=leagueReturns(hand,c.rake),x=result.returns[focalIndex].netBB
  if(Math.abs(result.returns.reduce((n,p)=>n+p.netBB,0)+result.rakeBB)>1e-7)throw Error('League chips not conserved')
  totalRakeBB+=result.rakeBB;returns.push(x);largeLosses+=Number(x<=-10);largeWins+=Number(x>=10)
  const hole=hand.scenario.seats[focalIndex].cards.filter((c):c is CardCode=>c!==null),tier=preflopHolding(hole).tier
  const own=history.filter(m=>m.id===focus),fold=own.find(m=>m.action==='fold')
  add(byPosition[position(hand.scenario,focus)]??=moments(),x);add(byStart[tier]??=moments(),x)
  add(byExit[fold?fold.street+' fold':hand.betting.players.filter(p=>!p.folded).length===1?'Uncontested win':'Showdown']??=moments(),x)
  const ledger=archivedHudHand(archived),measured=measureHud(ledger)[focus],pos=position(hand.scenario,focus)
  mergeHud(hud,measured);mergeHud(hudByPosition[pos]??={},measured)
  for(let j=0;j<ledger.decisions.length;j++)if(ledger.decisions[j].id===focus)auditDecision(contextual,ledger.decisions[j],hole,history[j].board??[],pos)
  for(const m of own){
   const ctx=m.observation!.context,aggressive=m.action==='raise'||m.action==='bet'
   if(m.street==='Preflop'&&ctx.canAggress&&ctx.preflopTier==='Unraised'){
    count(decisions,'Unraised '+tier+' | raise',aggressive)
    if(tier==='Strong'||tier==='Premium AA')count(decisions,'Premium/strong unraised | raise',aggressive)
   }
   if(m.street==='Preflop'&&!ctx.check)count(decisions,'Preflop '+tier+' | fold',m.action==='fold')
   if(m.street!=='Preflop'){
    const h=postflopHolding(hole,m.board!)!
    if(ctx.check&&ctx.canAggress&&h.credibility>=.55)count(decisions,m.street+' credible value | bet',aggressive)
    if(!ctx.check){
     if(h.nuts)count(decisions,m.street+' nuts facing bet | fold',m.action==='fold')
     if(m.street==='River'&&h.boardOnly&&(ctx.eligiblePrice??0)>=.30)count(decisions,'River board-only/high-card expensive | call',m.action==='call')
    }
   }
  }
 }
 const split=(m:Record<string,Moments>)=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,{hands:v.n,netBB:v.sum,bbPer100:v.sum*100/v.n}]))
 return {config:c,policyVersions:{regular:REG_POLICY_VERSION,preflop:PREFLOP_POLICY_VERSION},focalProfile:focal,opponentProfiles:[...opponents],...clusteredLeagueSummary(returns,c.tableSize),largeLosses,largeWins,totalRakeBB,hudVersion:HUD_VERSION,hud,hudByPosition,contextual,decisions,byPosition:split(byPosition),byStartingHand:split(byStart),byExit:split(byExit),returns}
}
/** Each deal is replayed with the focal profile in every seat. These are
 * dependent observations. Cluster standard errors by the distinct deal. */
export function clusteredLeagueSummary(returns:readonly number[],clusterSize:number){
 if(!Number.isInteger(clusterSize)||clusterSize<1||returns.length<clusterSize||returns.length%clusterSize)throw Error('Complete duplicate-deal blocks required')
 const clusters=moments()
 for(let i=0;i<returns.length;i+=clusterSize)add(clusters,returns.slice(i,i+clusterSize).reduce((n,x)=>n+x,0)/clusterSize)
 return {...summarize(clusters),hands:returns.length,independentDeals:clusters.n,netBB:clusters.sum*clusterSize}
}
export function pairedLeagueComparison(candidate:readonly number[],baseline:readonly number[],clusterSize:number){
 if(candidate.length!==baseline.length||!candidate.length)throw Error('Paired league runs must share deal count and ordering')
 return clusteredLeagueSummary(candidate.map((x,i)=>x-baseline[i]),clusterSize)
}
