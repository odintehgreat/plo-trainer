import {startBetting,playAction,advanceRound,pot,type Action,type Street} from './betting.ts'
import {actorLegal,type BotMove} from './bots.ts'
import type {Scenario} from './scenario.ts'
import {forumHands,type ForumHand} from './forumCaseData.ts'
import type {ManualHand} from './manualHand.ts'

export {forumHands,type ForumHand} from './forumCaseData.ts'
export interface ForumDecision {index:number;street:Street;hand:ManualHand;history:BotMove[];original?:{action:Action;amount:number}}
/** Strictly replay the source facts through the public betting engine. Every
 * Hero decision is captured BEFORE its original action. Future cards, payouts,
 * villain holdings and hypothetical policy likelihoods are never in snapshots. */
export function forumDecisions(c:ForumHand):ForumDecision[]{
 let scenario:Scenario={heroId:c.hero,dealerId:1,blinds:{small:c.blinds[0],big:c.blinds[1]},seats:c.stacks.map((stack,i)=>({id:i+1,stack,cards:i+1===c.hero?[...c.hole]:Array(4).fill(null)})),board:Array(5).fill(null)}
 let betting=startBetting(scenario)
 const history:BotMove[]=[],decisions:ForumDecision[]=[]
 const known=[...c.hole,...c.rounds.flatMap(r=>r.newCards)]
 if(c.hole.length!==4||new Set(known).size!==known.length)throw Error(c.id+': Invalid source cards')
 for(const [i,round] of c.rounds.entries()){
  if(i){
   betting=advanceRound(betting)
   const board=[...scenario.board.filter(c=>c!==null),...round.newCards]
   if(board.length!==i+2)throw Error(c.id+': Invalid board sequence')
   scenario={...scenario,board:Array.from({length:5},(_,j)=>board[j]??null)}
  }
  if(betting.street!==round.street)throw Error(c.id+': Street mismatch')
  for(const token of round.moves.trim().split(/\s+/).filter(Boolean)){
   const m=token.match(/^(\d+)([FXCBR?])(\d*)$/)
   if(!m)throw Error(c.id+': Invalid source action '+token)
   const id=Number(m[1]),code=m[2],legal=actorLegal(betting)
   if(betting.actorId!==id||!legal)throw Error(c.id+': Invalid source action order '+token)
   if(code==='?'){
    if(id!==c.hero||token!==round.moves.trim().split(/\s+/).at(-1)||i!==c.rounds.length-1)throw Error(c.id+': Unresolved decision must be final hero action')
    decisions.push({index:history.length,street:betting.street,hand:{scenario,betting},history:[...history]});continue
   }
   const action:Action=code==='F'?'fold':code==='X'?'check':code==='C'?'call':code==='B'?'bet':'raise'
   const amount=code==='R'?Number(m[3])-betting.players.find(p=>p.id===id)!.street:Number(m[3])
   if(action==='call'&&legal.call!==amount)throw Error(c.id+': Incorrect call '+token+' wanted '+legal.call)
   if(id===c.hero)decisions.push({index:history.length,street:betting.street,hand:{scenario,betting},history:[...history],original:{action,amount}})
   history.push({id,street:betting.street,action,amount,potBefore:pot(betting),board:scenario.board.filter(c=>c!==null)})
   betting=playAction(betting,id,action,amount)
  }
 }
 const featured=decisions.at(-1)
 if(!featured)throw Error(c.id+': No hero decision')
 if(c.featuredPot!==undefined&&pot(featured.hand.betting)!==c.featuredPot)throw Error(c.id+': Featured pot mismatch, expected '+c.featuredPot+' got '+pot(featured.hand.betting))
 return decisions
}
export const riverRaiseCase=forumHands[0]
export function buildRiverRaiseCase(){const {hand,history}=forumDecisions(riverRaiseCase).at(-1)!;return {hand,history}}
