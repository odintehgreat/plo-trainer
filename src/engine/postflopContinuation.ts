import {actorLegal} from './bots.ts'
import {pot,type Action,type BettingState} from './betting.ts'
import {riverCallPrice} from './riverPolicy.ts'
import type {PostflopHolding} from './postflopHolding.ts'
/** Fixed hero continuation after a sampled opposing bet/raise. Use the eligible
 * price (not inaccessible side pots), hand credibility, direct draws and
 * position/depth. No sampled villain cards or future card enter the decision. */
export function postflopContinuation(state:BettingState,h:PostflopHolding):{action:Action;amount:number}{
 const legal=actorLegal(state)
 if(!legal||state.actorId===null)throw Error('No legal postflop continuation')
 const actor=state.players.find(p=>p.id===state.actorId)!
 const others=state.players.filter(p=>p.id!==actor.id&&!p.folded)
 const crowd=Math.max(0,others.length-1),price=riverCallPrice(state,legal.call)
 const effective=Math.min(actor.remaining,Math.max(0,...others.map(p=>p.remaining+Math.max(0,p.street-actor.street))))
 const spr=effective/Math.max(1,pot(state))
 const river=state.street==='River'
 // River rank credibility and discounted direct-draw potential are not
 // showdown equity. The buffer accounts for a strong raising range.
 const playable=Math.min(.98,h.credibility+h.drawPotential*(1-h.credibility*.45))
 const buffer=.11+.045*crowd+(spr>3?.035:0)
 // Never fold recognized board nuts or turn a dry blocker into a call.
 if(h.nuts){
  if(legal.max!==null&&(river||h.redraw||spr<=2||crowd===0))return {action:legal.aggressive,amount:legal.max}
  return legal.check?{action:'check',amount:0}:{action:'call',amount:legal.call}
 }
 if(legal.max!==null&&h.category>=3&&playable>=.80&&h.redraw&&spr<=2&&crowd<=1)return {action:legal.aggressive,amount:legal.max}
 if(legal.check)return {action:'check',amount:0}
 if(h.boardOnly&&(!h.drawPotential||h.drawPotential<price+buffer))return {action:'fold',amount:0}
 return playable>=price+buffer?{action:'call',amount:legal.call}:{action:'fold',amount:0}
}
