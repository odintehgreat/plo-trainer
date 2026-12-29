import {actorLegal} from './bots.ts'
import {playAction,type BettingState} from './betting.ts'
import {analyzePreflop} from './preflop.ts'
import {isDoubleSuitedAces,preflopPosition} from './preflopPolicy.ts'
import type {ActionEstimate} from './actionRecommendation.ts'
import type {CardCode} from './cards.ts'

/** Explain the selected action, not an independent range chart. The public
 * position, price and legal options qualify the starting-hand lesson. */
export function preflopReason(state:BettingState,hole:CardCode[],choice:Pick<ActionEstimate,'action'|'risk'>,foldPressure=false){
 const hand=analyzePreflop(hole)
 const legal=actorLegal(state)
 if(!hand||!legal)return 'Choose this action at the current price; look for four cards that work well together.'
 const actor=state.players.find(p=>p.id===state.actorId)!
 const live=state.players.filter(p=>!p.folded)
 const opponents=live.filter(p=>p.id!==actor.id&&p.remaining>0)
 const headsUp=live.length===2,onButton=state.dealerId===actor.id
 const total=actor.street+choice.risk
 const canPlayLater=choice.risk<actor.remaining&&opponents.some(p=>p.remaining>Math.max(0,total-p.street))
 const inPosition=canPlayLater&&opponents.every(p=>preflopPosition(state,actor.id)>preflopPosition(state,p.id))
 const position=inPosition?(onButton&&headsUp?'You have the button heads-up, so ':onButton?'On the button, ':'In position, '):''
 const pairs=hand.ranks.filter((r,i,a)=>i===a.indexOf(r)&&a.filter(x=>x===r).length===2)
 const twoLowPairs=pairs.length===2&&Math.max(...pairs)<=8
 const highPair=pairs.some(r=>r>=12),doubleSuited=hand.suitedness==='Double-suited'
 const hasSuit=hand.suits.some(s=>s.count>=2),aceSuit=hand.suits.some(s=>s.count>=2&&s.ace)
 const ranks=[...new Set(hand.ranks)]
 // At least three distinct ranks in a legal straight window; four coordinated
 // ranks (or three different ranks including a pair) have no unrelated rank.
 const connected=Array.from({length:10},(_,i)=>i+1).some(low=>ranks.length>=3&&ranks.every(r=>r>=low&&r<=low+4||r===14&&low===1))
 const nutFlush=aceSuit?'nut flushes':'flushes'
 const coordination=connected&&hasSuit?'straights and '+nutFlush:connected?'straights':hasSuit?nutFlush:null
 const premium=isDoubleSuitedAces(hole)
 const highSupport=highPair&&(doubleSuited||connected||aceSuit)
 const allIn=!canPlayLater
 const verb=state.currentBet>state.bigBlind?'Reraise':'Raise'
 const looseCards=hand.rankPattern==='Trips in hand'||hand.rankPattern==='Four of a kind in hand'
 if(choice.action==='fold'){
  if(twoLowPairs)return 'Two low pairs can flop a set, but bigger sets are a risk. Fold rather than pay this price to try to hit.'
  if(looseCards)return 'In Omaha you use exactly two hole cards, so those extra matching ranks reduce your options. Fold rather than pay for a difficult flop.'
  if(highPair)return 'Your high pair can flop a big set, but the current price makes continuing unattractive. Save your chips for a better spot.'
  if(connected||doubleSuited||aceSuit)return 'Your hand can make '+(coordination??'strong flops')+', but it is not worth paying this price to see the flop.'
  return 'Your cards do not work together particularly well, so strong flops will be harder to find. Fold rather than pay to see one.'
 }
 if(choice.action==='check'){
  const closes=playAction(state,actor.id,'check').actorId===null
  const free=closes?'See the flop for free.':'You may get to see the flop for free.'
  if(twoLowPairs)return 'Check with two low pairs to keep the pot small and look for a set. '+free
  if(highPair||connected||hasSuit)return 'Check to see how the flop fits your '+(highPair?'pair':connected?'connected cards':'suited cards')+' without building a bigger pot yet. '+free
  return 'Check to keep the pot small with cards that do not work together well. '+free
 }
 if(choice.action==='call'){
  if(premium&&legal.max===null)return 'Call with your double-suited aces, which can make top set or either nut flush; no legal raise is available.'
  if(allIn)return twoLowPairs?'Call at this price with two low pairs and a chance to hit a set; no further betting is needed.':premium?'Call with double-suited aces and their several ways to win.':'Call at this price to contest the pot without committing more chips later.'
  if(twoLowPairs)return 'Call to keep the pot small with two low pairs. Look to put more money in when you flop a strong set or another big hand.'
  if(premium||highSupport)return 'Your high pair can flop a big set, and your side cards can make '+(premium?'either nut flush':coordination??'flushes')+'. Call rather than build an even bigger pot.'
  if(coordination)return 'Call to keep the pot small with a hand that can make '+coordination+'. Look to build the pot when you hit a strong flop.'
  if(highPair||pairs.length)return 'Call to keep the pot small with your '+(highPair?'high pair':'paired hand')+'. Look for a set before committing more chips.'
  return 'Call rather than make a bigger pot with cards that do not work together particularly well. Look for a strong flop before putting more money in.'
 }
 if(premium)return verb+' for value with double-suited aces: you can make top set or either nut flush. '+(position?position+'build the pot in position.':'Build the pot with a hand that can win in several ways.')
 if(highSupport)return verb+' for value with a high pair that can flop a big set or improve to '+(coordination??'a flush')+'. '+(position?position+'build the pot in position.':'Build the pot with a hand that can win in several ways.')
 if(twoLowPairs)return (headsUp?verb+' to put pressure on your opponent.':verb+' to narrow the field.')+' Two low pairs can flop a set, but bigger sets remain a risk.'
 if(connected&&hasSuit)return verb+' to build the pot with four cards that work together to make '+coordination+'.'+(position?' '+position+'you get to act last after the flop.':'')
 if(connected&&!foldPressure)return verb+' with cards that work together to make straights.'+(position?' '+position+'you can build the pot while acting last after the flop.':' A strong flop can give you several ways to improve.')
 if(highPair&&!foldPressure)return verb+' with your high pair to '+(headsUp?'put pressure on your opponent':'narrow the field')+'. Your pair can flop a big set, but you have limited backup.'
 if(foldPressure)return verb+' to put pressure on '+(headsUp?'your opponent':'the other players')+' and potentially win the pot now. '+(coordination?'You can still make '+coordination+' if called.':'Be careful if a stronger hand continues.')
 return verb+' to put pressure on '+(headsUp?'your opponent':'the other players')+'. '+(coordination?'Your cards can make '+coordination+', but be careful when you get called.':'Your cards have limited backup if you get called.')
}
