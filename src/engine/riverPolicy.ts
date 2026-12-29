import {bestMadeHand,type MadeHand} from './madeHand.ts'
import type {CardCode} from './cards.ts'
import type {BettingState} from './betting.ts'
import type {ActionContext,BotProfile} from './actionPolicy.ts'

/** Versioned river-only heuristic. Scores are showdown credibility against a
 * betting range, NOT equity or calibrated population frequencies. */
export const RIVER_POLICY_VERSION=1
export type RiverHolding={category:number;boardOnly:boolean;credibility:number;blocker:boolean;nuts:boolean}
const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
const rankOf=(c:CardCode)=>'23456789TJQKA'.indexOf(c[0])+2

/** Actual legal two-hole/three-board rank; danger depends on the public board.
 * Accept a previously evaluated rank where the response model already has one. */
export function riverHolding(hole:CardCode[],board:CardCode[],made?:MadeHand|null):RiverHolding|null{
 if(board.length!==5)return null
 return madeHolding(hole,board,made)
}

/** The same current made-hand assessment on any visible postflop board. */
export function madeHolding(hole:CardCode[],board:CardCode[],made?:MadeHand|null):RiverHolding|null{
 if(board.length<3||board.length>5)return null
 made??=bestMadeHand(hole,board)
 if(!made)return null
 const [category,primary,secondary]=made.rank
 const br=board.map(rankOf),counts=new Map<number,number>()
 for(const r of br)counts.set(r,(counts.get(r)??0)+1)
 const paired=counts.size<board.length,top=Math.max(...br)
 const flushSuit=['s','h','d','c'].find(s=>board.filter(c=>c[1]===s).length>=3)
 const highStraight=(cards:CardCode[])=>{
  const ranks=new Set(cards.map(rankOf));if(ranks.has(14))ranks.add(1)
  let high=0
  for(let n=5;n<=14;n++)if([...ranks].filter(r=>r>=n-4&&r<=n).length>=3)high=n
  return high
 }
 const straightHigh=highStraight(board),straightFlushHigh=flushSuit?highStraight(board.filter(c=>c[1]===flushSuit)):0
 const shared=category===0||((category===1||category===3)&&(counts.get(primary)??0)>=(category===1?2:3)&&!made.hole.some(c=>rankOf(c)===primary))
 const maxHole=Math.max(...made.hole.map(rankOf))
 // A dry nut-flush blocker is useful for bluffs, not a made flush.
 const missingHigh=flushSuit?'AKQJT98765432'.split('').find(r=>!board.includes((r+flushSuit) as CardCode)):undefined
 const blocker=!!flushSuit&&!!missingHigh&&hole.includes((missingHigh+flushSuit) as CardCode)&&category<5
 let credibility:number
 if(shared)credibility=.012+.023*(maxHole-2)/12
 else if(category===1){
  credibility=primary>top?.32:primary===top?.27:primary>=Math.max(...br.filter(r=>r!==top))?.20:.12
  if(straightHigh)credibility*=.72
  if(flushSuit)credibility*=.68
 }else if(category===2){
  credibility=primary===top&&secondary>=Math.max(...br.filter(r=>r!==top))?.48:.39
  if(paired)credibility*=.72
  if(straightHigh)credibility*=.76
  if(flushSuit)credibility*=.70
 }else if(category===3){
  credibility=.58+.07*(primary-2)/12
  if(paired)credibility*=.78
  if(straightHigh)credibility*=.72
  if(flushSuit)credibility*=.68
 }else if(category===4){
  credibility=primary===straightHigh?.82:.62+.12*(primary-5)/9
  if(paired)credibility*=.64
  if(flushSuit)credibility*=.58
 }else if(category===5){
  const privateHigh=Math.max(...made.hole.map(rankOf))
  credibility=missingHigh&&made.hole.some(c=>c[0]===missingHigh)?.86:.66+.13*(privateHigh-2)/12
  if(paired)credibility*=.70
 }else if(category===6){
  // Full houses vary considerably on paired, trips and double-paired boards.
  const highestTrip=Math.max(...br.filter(r=>(counts.get(r)??0)>=2),0)
  credibility=primary>=highestTrip?.90:.76
 }else credibility=category===8?.995:.96
 // Cheap, conservative recognition of unambiguous board nuts. Ambiguous
 // blockers/full houses remain strong scores rather than a guaranteed nut rank.
 const nuts=category===8&&primary===straightFlushHigh||
  category===7&&!straightFlushHigh&&primary===Math.max(...br.filter(r=>[2,3].includes(counts.get(r)??0)))||
  category===5&&!paired&&!straightFlushHigh&&!!missingHigh&&made.hole.some(c=>c[0]===missingHigh)||
  category===4&&!paired&&!flushSuit&&primary===straightHigh||
  category===3&&!paired&&!flushSuit&&!straightHigh&&primary===top
 return {category,boardOnly:shared,credibility:nuts?.995:clamp(credibility),blocker,nuts}
}

/** Use the same one-roll action partition as other streets; aggression, then
 * call, then fold. No chance of improving after the last community card. */
export function riverThresholds(context:ActionContext,profile:BotProfile,h:RiverHolding){
 const s=context.strategy!,price=context.riverPrice??context.call/Math.max(1,context.pot+context.call)
 const crowd=Math.max(0,s.opponents-1),late=s.position-.5
 const ag=clamp(profile.aggression),looseness=.35-clamp(profile.fold)
 const strength=h.credibility
 const bluffScale=h.boardOnly?(h.blocker?.25:.08):strength<.35?(h.blocker?.13:.035):0
 const valueScale=clamp((strength-.34)*2.5,0,1.65)
 const crowdBluff=1/(1+2*crowd)
 const aggression=context.canAggress?clamp(ag*(context.check?valueScale+bluffScale*crowdBluff*(1+.5*late):Math.max(0,(strength-.63)*3.5)+bluffScale*.12*crowdBluff),0,.85):0
 if(context.check||h.nuts)return {aggression,foldCut:1}
 // A bet represents a stronger range than a random hand. Tightness, sizing
 // and extra opponents shift the decision, not the underlying poker rank.
 const margin=strength-price-.075+.23*looseness-Math.min(.35,.09*crowd*(1-strength))+.025*late
 let call=1/(1+Math.exp(-margin/.085))
 if(h.boardOnly){
  // Occasional cheap heads-up bluff catches are possible; never routinely pay
  // meaningful river wagers with a hand whose only rank is on the board.
  const cheap=clamp(1-price/.25)
  const cap=(.07+.13*clamp(looseness+.35))*(.02+.98*cheap*cheap)/(1+3*crowd)
  call=Math.min(call,cap)
 }
 return {aggression,foldCut:aggression+(1-aggression)*clamp(call,.0001,.9995)}
}

/** Public price of a call against committed, eligible chips only. Excludes
 * unmatched future calls rather than assuming they will enter the pot. */
export function riverCallPrice(state:BettingState,call:number){
 const actor=state.players.find(p=>p.id===state.actorId)
 if(!actor||call<=0)return 0
 const cap=actor.total+call
 const eligible=call+state.players.reduce((sum,p)=>sum+Math.min(p.total,cap),0)
 return call/Math.max(1,eligible)
}
