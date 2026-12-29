import {analyzePreflop} from './preflop.ts'
import type {CardCode} from './cards.ts'
import type {BettingState,Action} from './betting.ts'
import type {ActionContext,BotProfile} from './actionPolicy.ts'
import type {actorLegal} from './bots.ts'

/** V1 is preserved for historical double-suited-AA observations. */
export const LEGACY_PREMIUM_PREFLOP_VERSION=1
export const PREFLOP_POLICY_VERSION=2
export function isDoubleSuitedAces(hole:CardCode[]){
 const aces=hole.filter(c=>c[0]==='A')
 return hole.length===4&&new Set(hole).size===4&&aces.length===2&&aces.every(a=>hole.filter(c=>c[1]===a[1]).length===2)
}
/** Postflop position, not preflop action order (BTN/SB is last postflop HU). */
export function preflopPosition(state:BettingState,id:number){
 const n=state.players.length,button=state.players.findIndex(p=>p.id===state.dealerId),offset=(state.players.findIndex(p=>p.id===id)-button+n)%n
 return ((offset+n-1)%n)/Math.max(1,n-1)
}
export const preflopClasses=['Premium AA','Strong','Playable','Low pairs','Speculative','Weak'] as const
export type PreflopClass=typeof preflopClasses[number]
export type PreflopHolding={tier:PreflopClass}
export type PreflopRaiseTier='Unraised'|'Raised'|'Reraised'|'Unknown raised'
export function preflopRaiseTier(state:BettingState):PreflopRaiseTier{
 if(state.currentBet<=state.bigBlind)return 'Unraised'
 return state.preflopRaises===undefined?'Unknown raised':state.preflopRaises>=2?'Reraised':'Raised'
}
/** Mutually exclusive structural tiers; these are not solved rankings/equity. */
export function preflopHolding(hole:CardCode[]):PreflopHolding{
 const h=analyzePreflop(hole)
 if(!h||h.rankPattern==='Trips in hand'||h.rankPattern==='Four of a kind in hand')return {tier:'Weak'}
 if(isDoubleSuitedAces(hole))return {tier:'Premium AA'}
 const unique=[...new Set(h.ranks)],pairs=unique.filter(r=>h.ranks.filter(x=>x===r).length===2)
 const highPair=pairs.some(r=>r>=12),ds=h.suitedness==='Double-suited',suited=h.suits.some(s=>s.count>=2),aceSuit=h.suits.some(s=>s.count>=2&&s.ace)
 const connected=unique.length>=3&&Array.from({length:10},(_,i)=>i+1).some(low=>unique.every(r=>r>=low&&r<=low+4||r===14&&low===1))
 const highConnected=connected&&unique.length===4&&h.ranks[0]>=11&&h.ranks[3]>=7
 if(pairs.length===2&&pairs[0]<=8)return {tier:'Low pairs'}
 if(highPair&&(ds||connected||aceSuit)||highConnected&&suited||pairs.length===2&&pairs[0]>=12&&pairs[1]>=10)return {tier:'Strong'}
 if(h.aces===2||highPair||connected&&suited||highConnected||ds&&(h.straightPairs>=4||h.broadwayCards>=2)||aceSuit&&(pairs.length>0||h.straightPairs>=3))return {tier:'Playable'}
 if(pairs.length||ds||aceSuit||connected||suited&&h.straightPairs>=3)return {tier:'Speculative'}
 return {tier:'Weak'}
}
export function premiumPreflopContext(state:BettingState,id:number){
 const p=state.players.find(p=>p.id===id)!
 const opponents=state.players.filter(q=>q.id!==id&&!q.folded)
 return {preflopPolicy:PREFLOP_POLICY_VERSION,preflopPosition:preflopPosition(state,id),preflopTier:preflopRaiseTier(state),preflopEffectiveBB:Math.min(p.starting,Math.max(0,...opponents.map(q=>q.starting)))/state.bigBlind}
}
const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
const base:Record<Exclude<PreflopClass,'Premium AA'>,{raise:number;play:number;penalty:number}>={
 Strong:{raise:.65,play:.96,penalty:.13},
 Playable:{raise:.34,play:.77,penalty:.25},
 'Low pairs':{raise:.045,play:.51,penalty:.29},
 Speculative:{raise:.10,play:.43,penalty:.26},
 Weak:{raise:.018,play:.13,penalty:.12}
}
/** Calibratable class-specific continuation bands, conditional on action price,
 * position, field size, effective starting stack and public raise tier. */
export function preflopThresholds(context:ActionContext,profile:BotProfile,holding:PreflopHolding){
 if(holding.tier==='Premium AA')return premiumAcesThresholds(context,profile)
 const s=context.strategy!,b=base[holding.tier],pos=context.preflopPosition??0,late=pos-.5
 const tier=context.preflopTier??(s.facingRaise?'Unknown raised':'Unraised'),raised=tier!=='Unraised',reraise=tier==='Reraised'
 const ag=profile.weights?(raised?profile.weights.threeBet:profile.weights.preAgg):profile.aggression
 const fo=profile.weights?.preFold??profile.fold
 const crowd=Math.max(0,s.opponents-1),price=context.call/Math.max(1,context.pot+context.call)
 const depth=context.preflopEffectiveBB??100,short=depth<=25,deep=depth>=150
 const speculative=holding.tier==='Low pairs'||holding.tier==='Speculative'
 const headsUp=s.opponents===1
 // Heads-up blind defense can be much wider; a single open is not a 4-bet.
 const defense=headsUp?(.14+(raised&&!reraise&&pos<.25?.18:0)):0
 const pricePenalty=(raised?(headsUp?.30:.62):.22)*price
 const stackPenalty=(short&&speculative?.15:0)+(deep&&reraise&&holding.tier!=='Strong'?.07:0)
 const table=context.regPolicy===1?context.tablePressure:undefined
 const marginal=holding.tier!=='Strong',unopened=!raised
 const threats=table&&unopened?Math.min(.28,.065*table.aggressive):0
 const steal=table&&unopened&&pos>=.65&&table.funded<=2?Math.max(0,table.tight-table.sticky-table.aggressive)*.055:0
 const discipline=table&&marginal&&(profile.archetype==='tight-aggressive'||profile.archetype==='tight-passive')?.045:0
 const continuation=clamp(b.play+(.35-fo)*.65+.16*late+.035*(headsUp?1:0)+defense-.035*crowd-pricePenalty-(raised?b.penalty*(reraise?1.5:headsUp?.35:.8):0)-stackPenalty-(marginal?threats*.6+discipline:0)+(marginal?steal*.35:0),.015,.985)
 const raiseBase=clamp(b.raise*(1+(late*.45))-(raised?b.penalty*.45:0)-(reraise?b.penalty*.35:0)-.025*crowd-(marginal?threats:0)+(marginal?steal:0),holding.tier==='Weak'?.005:.008,.97)
 const aggression=context.canAggress?Math.min(context.check?1:continuation,clamp(raiseBase*(raised?(reraise?.42:.82):1)*(ag/.20),0,.97)):0
 return {aggression,foldCut:context.check?1:Math.max(aggression,continuation)}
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

/** Fixed Hero continuation after modeled further aggression, using no hidden data.
 * Premium AA pot-reraises; stronger hands can continue, speculative hands
 * require an inexpensive price and sufficient depth. This is not a solver. */
export function preflopContinuation(state:BettingState,legal:NonNullable<ReturnType<typeof actorLegal>>,holding:PreflopHolding):{action:Action;amount:number}{
 if(holding.tier==='Premium AA')return premiumAcesContinuation(legal)
 if(legal.check)return {action:'check',amount:0}
 const context={...premiumPreflopContext(state,state.actorId!),check:legal.check,call:legal.call,canAggress:legal.max!==null,aggressive:legal.aggressive,pot:state.players.reduce((sum,p)=>sum+p.total,0),strategy:{street:'Preflop',position:0,opponents:state.players.filter(p=>!p.folded).length-1,spr:0,facingRaise:state.currentBet>state.bigBlind}}
 const t=preflopThresholds(context,{aggression:.2,fold:.35},holding)
 if(holding.tier==='Strong'&&t.aggression>=.54&&legal.max!==null&&(context.preflopTier!=='Reraised'&&context.preflopTier!=='Unknown raised'||context.preflopEffectiveBB<=25))return {action:legal.aggressive,amount:legal.max}
 return t.foldCut>=.5?{action:'call',amount:legal.call}:{action:'fold',amount:0}
}
