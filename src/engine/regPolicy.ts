import {profileAtTableSize,type ActionContext,type BotProfile} from './actionPolicy.ts'
import type {BettingState} from './betting.ts'
import type {PostflopHolding} from './postflopHolding.ts'
import {riverThresholds} from './riverPolicy.ts'

export const REG_POLICY_VERSION=1
export type RegArchetype='balanced'|'tight-passive'|'loose-passive'|'tight-aggressive'|'loose-aggressive'|'passive'|'aggressive'
export interface TablePressure {aggressive:number;sticky:number;tight:number;funded:number}
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n))
export const archetypeNotes:Record<RegArchetype,{wins:string;weakness:string}>={
 balanced:{wins:'Selects value bets and good draws, uses position, avoids paying off strong lines.',weakness:'Can give up too often against credible pressure if its medium-strength range is capped.'},
 'tight-passive':{wins:'Saves chips by declining marginal spots; continues with strong hands and draws.',weakness:'Can surrender small pots and blinds too readily; strong aggression deserves respect.'},
 'loose-passive':{wins:'Stays in with playable pairs, draws and bluff-catchers, extracting value when opponents overbluff.',weakness:'Pays too much with second-best hands; value bet rather than bluff indiscriminately.'},
 'tight-aggressive':{wins:'Enters selectively and puts pressure on opponents with strong made hands and strong draws.',weakness:'May be too predictable or overfold marginal defenses; respect tight multiway raises.'},
 'loose-aggressive':{wins:'Uses position, larger bets, redraws and selected bluffs to deny equity and attack weak ranges.',weakness:'Can overextend a wide range; defend strong hands and avoid marginal opens into frequent reraises.'},
 passive:{wins:'Keeps pots small, takes cheap cards and calls credible made hands or draws.',weakness:'May give away free cards and miss thin value.'},
 aggressive:{wins:'Contests pots with value and purposeful semi-bluffs, particularly heads-up.',weakness:'Can be trapped or forced to relinquish weaker aggressive hands.'},
}
export function isPressureProfile(p:BotProfile){return (p.weights?.threeBet??p.aggression)>=.35}
export function publicTablePressure(state:BettingState,id:number,profiles:(id:number)=>BotProfile):TablePressure{
 const actor=state.players.find(p=>p.id===id)
 const funded=state.players.filter(p=>p.id!==id&&!p.folded&&p.remaining>Math.max(0,state.currentBet-p.street)&&!!actor&&actor.remaining>0)
 const others=funded.map(p=>profileAtTableSize(profiles(p.id),state.players.length))
 return {funded:others.length,aggressive:others.filter(isPressureProfile).length,sticky:others.filter(p=>(p.weights?.flopFold??p.fold)<=.22).length,tight:others.filter(p=>(p.weights?.preFold??p.fold)>=.48).length}
}

/** Relative hand/playability heuristics, NOT solved frequencies or measured
 * player populations. One-roll action partition used everywhere. */
export function regularThresholds(context:ActionContext,profile:BotProfile,h:PostflopHolding){
 const s=context.strategy!,table=context.tablePressure,river=s.street==='River'
 const crowd=Math.max(0,s.opponents-1),late=s.position-.5,headsUp=s.opponents===1
 const ag=clamp(s.street==='Flop'?(profile.weights?.flopAgg??profile.aggression):profile.aggression)
 const fo=clamp(s.street==='Flop'?(profile.weights?.flopFold??profile.fold):profile.fold)
 const scale=clamp(ag/.20,0,2.3),c=h.credibility,d=h.drawPotential
 const price=context.eligiblePrice??context.riverPrice??context.call/Math.max(1,context.pot+context.call)
 const sticky=(table?.sticky??0)/Math.max(1,table?.funded??0),tight=(table?.tight??0)/Math.max(1,table?.funded??0)
 const pressure=(table?.aggressive??0)/Math.max(1,table?.funded??0)
 const lag=profile.archetype==='loose-aggressive'||profile.archetype==='aggressive'
 const passive=profile.archetype==='loose-passive'||profile.archetype==='tight-passive'||profile.archetype==='passive'
 // No pure air barreling into a crowd. Credible blockers, combo draws,
 // position and a likely folder support pressure, rather than 'random LAG'.
 const bluff=(h.blocker?.075:headsUp?.022:.002)*(headsUp?1:1/(1+5*crowd))*(1+.65*late)*(1+.8*tight)*(1-.70*sticky)
 const value=h.nuts?.76:Math.max(0,c-(context.check?.28:.60))*(context.check?1.16:1.55)
 const semi=river?0:d*(context.check?.85:.40)*(1+.45*late)/(1+.48*crowd)*(1+.40*tight)*(1-.30*sticky)
 const initiative=context.check&&s.hasInitiative&&headsUp&&(c>.13||d>0||h.blocker)?(.08+.12*d)*(1+.5*late):0
 const attack=scale*(value+semi*(lag?1.2:passive?.80:1)+bluff*(lag?1.3:passive?.35:1)*(context.check?1:.10)+initiative)*(context.check?1:1-.35*price)
 // Respect deep multiway pressure without giving up value or premium redraws.
 const restraint=h.nuts||h.redraw?1:Math.max(.40,1-.14*crowd-.16*pressure*(s.spr>2?1:0))
 const aggression=context.canAggress?clamp(attack*restraint,0,.96):0
 if(context.check||h.nuts)return {aggression,foldCut:1}
 let call:number
 if(river){
  const base=riverThresholds(context,profile,h)
  call=base.aggression<1?(base.foldCut-base.aggression)/(1-base.aggression):1
 }else{
  const playable=c+d*(1-.45*c)
  const margin=playable-price-.105+(.35-fo)*.38-.055*crowd+.04*late-(s.spr>3&&h.category<2?.045:0)
  call=1/(1+Math.exp(-margin/.095))
  // A naked overcard or rank belonging to the board is not a draw.
  if(h.boardOnly&&!d)call=Math.min(call,(.025+.075*(1-fo))*Math.max(.01,1-price/.28)/(1+2*crowd))
 }
 return {aggression,foldCut:aggression+(1-aggression)*clamp(call,0,.9995)}
}
