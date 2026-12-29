import type {CardCode} from './cards.ts'
import type {BettingState,Action} from './betting.ts'
import type {ActionContext,BotProfile} from './actionPolicy.ts'
import type {actorLegal} from './bots.ts'

/** Narrow premium-hand policy; other starting-hand ranges remain heuristic. */
export const PREFLOP_POLICY_VERSION=1
export function isDoubleSuitedAces(hole:CardCode[]){
 const aces=hole.filter(c=>c[0]==='A')
 return hole.length===4&&new Set(hole).size===4&&aces.length===2&&aces.every(a=>hole.filter(c=>c[1]===a[1]).length===2)
}
/** Postflop position, not preflop action order (BTN/SB is last postflop HU). */
export function preflopPosition(state:BettingState,id:number){
 const n=state.players.length,button=state.players.findIndex(p=>p.id===state.dealerId),offset=(state.players.findIndex(p=>p.id===id)-button+n)%n
 return ((offset+n-1)%n)/Math.max(1,n-1)
}
export function premiumPreflopContext(state:BettingState,id:number){
 return {preflopPolicy:PREFLOP_POLICY_VERSION,preflopPosition:preflopPosition(state,id)}
}
/** The configured zero-aggression setting remains a literal no-raise setting.
 * All normal archetypes strongly prefer to raise/reraise premium AA. */
export function premiumAcesThresholds(context:ActionContext,profile:BotProfile){
 const s=context.strategy!,position=context.preflopPosition??0
 const ag=profile.weights?(s.facingRaise?profile.weights.threeBet:profile.weights.preAgg):profile.aggression
 const crowd=Math.max(0,s.opponents-1)
 const target=Math.min(.995,.88+.085*position+(s.opponents===1?.035:0)+.035*ag-.025*crowd/(1+crowd))
 return {aggression:context.canAggress?target*Math.max(0,Math.min(1,ag/.05)):0,foldCut:1}
}
/** Hero keeps playing premium aces after a modeled further raise. No sampled
 * opponent holdings or future board are needed to make this decision. */
export function premiumAcesContinuation(legal:NonNullable<ReturnType<typeof actorLegal>>):{action:Action;amount:number}{
 if(legal.max!==null&&legal.min!==null)return {action:legal.aggressive,amount:legal.max}
 return legal.check?{action:'check',amount:0}:{action:'call',amount:legal.call}
}
