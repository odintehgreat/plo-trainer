import {REG_POLICY_VERSION} from './regPolicy.ts'
import {beginHand,actHand} from './manualHand.ts'
import {botMoveForHand,type BotProfile,type BotStyle,type BotMove,profileFor} from './bots.ts'
import {seededRandom} from './partialEquity.ts'
import {hudStats,type HudRow} from './hudStats.ts'
import {position,type Scenario} from './scenario.ts'
import {streets,type Street} from './betting.ts'
import {sizingPosition} from './sizingStats.ts'
import {preflopHolding,PREFLOP_POLICY_VERSION} from './preflopPolicy.ts'
import {riverHolding,RIVER_POLICY_VERSION} from './riverPolicy.ts'
import {sizingBiasFor} from './actionPolicy.ts'
import type {ArchivedHand} from './sessionArchive.ts'

export const targetMetrics=[['VPIP','vpip'],['PFR','pfr'],['3-bet','threeBet'],['Flop c-bet','flopCbet'],['Flop fold to c-bet','foldFlopCbet']] as const
export function wilson(hits:number,n:number){
 if(!n)return [0,1]
 const p=hits/n,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d,r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
 return [Math.max(0,c-r),Math.min(1,c+r)]
}
type SizeStats={flexible:number;fixed:number;unknown:number;small:number;middle:number;large:number;sum:number;squares:number}
const emptySize=():SizeStats=>({flexible:0,fixed:0,unknown:0,small:0,middle:0,large:0,sum:0,squares:0})
type Actions={opportunities:number;fold:number;call:number;check:number;raise:number;legalRaise:number;limp:number;limpOpportunity:number;open:number;openOpportunity:number;threeBet:number;threeBetOpportunity:number;furtherRaise:number;furtherRaiseOpportunity:number;continueOpportunity:number;continued:number}
const emptyActions=():Actions=>({opportunities:0,fold:0,call:0,check:0,raise:0,legalRaise:0,limp:0,limpOpportunity:0,open:0,openOpportunity:0,threeBet:0,threeBetOpportunity:0,furtherRaise:0,furtherRaiseOpportunity:0,continueOpportunity:0,continued:0})
function countAction(row:Actions,m:BotMove,raised?:string,unopened=false){
 row.opportunities++;row.legalRaise+=Number(!!m.observation?.context.canAggress)
 const action=m.action==='bet'?'raise':m.action
 row[action]++
 if(!m.observation?.context.check){row.continueOpportunity++;row.continued+=Number(action==='call'||action==='raise')}
 const can=!!m.observation?.context.canAggress
 if(raised==='Unraised'){row.limpOpportunity+=Number(!m.observation?.context.check);row.limp+=Number(action==='call');row.openOpportunity+=Number(can&&unopened);row.open+=Number(action==='raise'&&unopened)}
 else if(raised==='Raised'){row.threeBetOpportunity+=Number(can);row.threeBet+=Number(action==='raise')}
 else if(raised==='Reraised'){row.furtherRaiseOpportunity+=Number(can);row.furtherRaise+=Number(action==='raise')}
}
export function sizingReadout(row:SizeStats){
 const n=row.flexible,mean=n?row.sum/n:null
 const margin=n>1&&mean!==null?1.96*Math.sqrt(Math.max(0,(row.squares-n*mean*mean)/(n-1))/n):null
 return {...row,mean,interval:mean!==null&&margin!==null?[Math.max(0,mean-margin),Math.min(1,mean+margin)]:null}
}
/** Each initial deal gets its own seed so fitting a different policy cannot
 * change subsequent starting hands. Only completed simulations are reported. */
export function simulateProfileReport(config:Scenario,id:number,profile:BotProfile,style:BotStyle,count:number,seed:number,detail=true){
 if(!Number.isInteger(count)||count<1||count>10000)throw Error('Use 1–10000 hands')
 if(!config.seats.some(s=>s.id===id))throw Error('Choose a seat on the table')
 const hands:ArchivedHand[]=[],sizes=Object.fromEntries(streets.map(s=>[s,emptySize()])) as Record<Street,SizeStats>
 const preflop:Record<string,Actions>={},river:Record<string,Actions>={}
 for(let i=0;i<count;i++){
  const random=seededRandom((seed+Math.imul(i+1,0x9e3779b9))>>>0)
  let hand=beginHand({...config,dealerId:config.seats[i%config.seats.length].id},random)
  const history:BotMove[]=[]
  for(let step=0;!hand.result&&step<1000;step++){
   const actor=hand.betting.actorId!,move=botMoveForHand(hand,style,random,actor===id?profile:profileFor(style,{},actor),{[id]:profile})
   if(actor===id){
    const s=sizingPosition(move),summary=sizes[move.street as Street]
    if(s){summary[s.kind]++;if(s.kind==='flexible'){const x=s.position;summary.sum+=x;summary.squares+=x*x;summary[x<1/3?'small':x<2/3?'middle':'large']++}}
    if(detail){
     const hole=hand.scenario.seats.find(s=>s.id===actor)!.cards.filter(c=>c!==null),ctx=move.observation!.context
     if(move.street==='Preflop'){
      const tier=ctx.preflopTier??'Unknown raised',depth=ctx.preflopEffectiveBB??0,stack=depth<=25?'≤25 BB':depth>=150?'≥150 BB':'>25–<150 BB'
      const unopened=!history.some(m=>m.street==='Preflop'&&(m.action==='call'||m.action==='raise'))
      const key=[preflopHolding(hole).tier,position(hand.scenario,id),tier,stack,ctx.strategy!.opponents===1?'Heads-up':'Multiway'].join(' | ')
      countAction(preflop[key]??=emptyActions(),move,tier,unopened)
     }else if(move.street==='River'&&!ctx.check){
      const h=riverHolding(hole,move.board!)!,tier=h.nuts?'Recognized nuts':h.boardOnly?'High card / board only':h.category>=4?'Straight or better':h.category>=2?'Two pair / trips':'One pair'
      const price=(ctx.riverPrice??0)<.15?'Cheap (<15%)':(ctx.riverPrice??0)<.30?'Medium (15–30%)':'High (≥30%)'
      const key=[tier,price,ctx.strategy!.opponents===1?'Heads-up':'Multiway'].join(' | ')
      countAction(river[key]??=emptyActions(),move)
     }
    }
   }
   history.push(move);hand=actHand(hand,actor,move.action,move.amount,random)
  }
  if(!hand.result)throw Error('Simulation exceeded action limit')
  hands.push({number:i+1,hand,history,checkpoints:[]})
 }
 const net=hands.map(({hand})=>(hand.result!.players.find(p=>p.id===id)!.stack-hand.betting.players.find(p=>p.id===id)!.starting)/hand.betting.bigBlind)
 const mean=net.reduce((sum,n)=>sum+n,0)/count,variance=net.reduce((sum,n)=>sum+(n-mean)**2,0)/Math.max(1,count-1)
 return {hands:count,seed,netBB:mean*count,bbPer100:100*mean,standardErrorBB100:100*Math.sqrt(variance/count),hud:hudStats(hands)[id]??{},sizing:Object.fromEntries(streets.map(s=>[s,sizingReadout(sizes[s])])) as Record<Street,ReturnType<typeof sizingReadout>>,preflop,river}
}
export function simulateProfile(config:Scenario,id:number,profile:BotProfile,style:BotStyle,count:number,seed:number):HudRow{
 return simulateProfileReport(config,id,profile,style,count,seed,false).hud
}
export function fitProfile(config:Scenario,id:number,profile:BotProfile,style:BotStyle,count=250,seed=42,onProgress?:(fraction:number)=>void){
 if(!Number.isInteger(count)||count<1||count>5000)throw Error('Use 1–5000 hands per candidate')
 const targets=profile.targets??{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45}
 const targetStreets=streets.filter(s=>profile.sizingTargets?.[s]!==undefined)
 if(targetStreets.some(s=>!Number.isFinite(profile.sizingTargets![s])||profile.sizingTargets![s]!<0||profile.sizingTargets![s]!>100))throw Error('Sizing targets must be 0–100%')
 // A few rare c-bet/river observations should not dominate reliable VPIP/PFR
 // measurements. Shrink the contribution of sparse targets and penalize scarcity.
 const loss=(rate:number|null,n:number,goal:number)=>{const w=n/(n+20);return w*((rate??goal)-goal)**2+(1-w)*400}
 const score=(r:ReturnType<typeof simulateProfileReport>)=>{
  const actions=targetMetrics.map(([key,target])=>{const c=r.hud[key];return loss(c?.opportunities?100*c.hits/c.opportunities:null,c?.opportunities??0,targets[target])})
  const pre=actions.slice(0,3).reduce((sum,n)=>sum+n,0),post=actions.slice(3).reduce((sum,n)=>sum+n,0)
  const sizes=Object.fromEntries(targetStreets.map(s=>{const x=r.sizing[s];return [s,loss(x.mean===null?null:100*x.mean,x.flexible,profile.sizingTargets![s]!)]})) as Partial<Record<Street,number>>
  return {pre,post,sizes,total:pre+post+Object.values(sizes).reduce((sum,n)=>sum+n,0)}
 }
 let best={...profile,targets,weights:profile.weights??(config.seats.length===2?profile.headsUpWeights:undefined)??{preAgg:profile.aggression,preFold:profile.fold,threeBet:profile.aggression,flopAgg:profile.aggression,flopFold:profile.fold}}
 const evalProfile=(p:BotProfile)=>score(simulateProfileReport(config,id,p,style,count,seed,false))
 const total=1+4*(5+targetStreets.length)+2
 let bestScore=evalProfile(best),done=1;const tick=()=>onProgress?.(++done/total)
 for(const step of [.20,.08]){
  for(const key of ['preAgg','preFold','threeBet','flopAgg','flopFold'] as const){
   const base=best,axis=key==='flopAgg'||key==='flopFold'?'post':'pre'
   for(const direction of [-1,1]){
    const candidate={...base,weights:{...base.weights,[key]:Math.max(0,Math.min(1,base.weights[key]+step*direction))}}
    const next=evalProfile(candidate)
    // Fit preflop action weights against preflop targets; otherwise a noisy
    // later-street statistic can undo reasonable opening/defense behavior.
    if(next[axis]<bestScore[axis]){best=candidate;bestScore=next}tick()
   }
  }
  for(const street of targetStreets){
   const base=best,objective=(r:typeof bestScore)=>(r.sizes[street]??0)+.10*(r.pre+r.post)
   for(const direction of [-1,1]){
    const candidate={...base,streetSizingBias:{...base.streetSizingBias,[street]:Math.max(-1,Math.min(1,sizingBiasFor(base,street)+step*2*direction))}}
    const next=evalProfile(candidate)
    if(objective(next)<objective(bestScore)){best=candidate;bestScore=next}tick()
   }
  }
 }
 const training=simulateProfileReport(config,id,best,style,count,seed);tick()
 const holdoutSeed=(seed^0x9e3779b9)>>>0,holdout=simulateProfileReport(config,id,best,style,count*2,holdoutSeed);tick()
 return {version:1,policyVersions:{preflop:PREFLOP_POLICY_VERSION,river:RIVER_POLICY_VERSION,regular:REG_POLICY_VERSION},id,style,tableSize:config.seats.length,scenario:{...config,seats:config.seats.map(s=>({...s,cards:s.cards.map(()=>null)})),board:config.board.map(()=>null)},profile:best,trainingError:Math.sqrt(bestScore.total/(5+targetStreets.length)),training,holdout:holdout.hud,holdoutReport:holdout}
}
