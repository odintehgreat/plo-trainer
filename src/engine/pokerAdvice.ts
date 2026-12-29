import {actorLegal} from './bots.ts'
import {playAction,pot,type BettingState} from './betting.ts'
import {recommendAction,actionCandidates,type ActionEstimate} from './actionRecommendation.ts'
import type {ExplainableEstimate} from './decisionExplanation.ts'
import {bestMadeHand,compareRanks} from './madeHand.ts'
import {boardNuts,boardTexture} from './boardIntelligence.ts'
import {drawFeatures} from './posteriorRanges.ts'
import {analyzePreflop} from './preflop.ts'
import {aggressiveSizePreview} from './potSizing.ts'
import type {CardCode} from './cards.ts'

export type PokerAdvice={choice:ActionEstimate;confidence:'favored'|'tentative';title:string;streetTotal?:number;reason:string;lowSamples:boolean}

/** Display poker-native sizing while preserving the exact amount the engine evaluated. */
export function pokerActionLabel(state:BettingState,choice:Pick<ActionEstimate,'action'|'risk'>):{title:string;streetTotal?:number}{
 const {action,risk}=choice
 if(action!=='bet'&&action!=='raise')return {title:action==='check'?'Check':action==='call'?'Call':'Fold'}
 const legal=actorLegal(state),preview=aggressiveSizePreview(state,risk)
 const verb=action==='bet'?'Bet':'Raise'
 if(!legal||!preview||preview.action!==action)return {title:verb}
 const actor=state.players.find(p=>p.id===state.actorId)!
 if(risk===actor.remaining)return {title:verb+' all-in',streetTotal:preview.streetTotal}
 const afterCall=pot(state)+legal.call,increment=risk-legal.call
 const fractions=[['pot',1],['⅔ pot',2/3],['½ pot',1/2],['⅓ pot',1/3]] as const
 const size=fractions.filter(([,f])=>Math.round(afterCall*f)===increment).sort((a,b)=>Math.abs(a[1]-increment/afterCall)-Math.abs(b[1]-increment/afterCall))[0]?.[0]
 return {title:size?verb+' '+size:risk===legal.min?verb+' minimum':verb+' '+Math.round(100*increment/Math.max(1,afterCall))+'% pot',streetTotal:preview.streetTotal}
}
function handFacts(hole:CardCode[],board:CardCode[]){
 const made=bestMadeHand(hole,board),rank=made?.rank[0]??0
 const pre=analyzePreflop(hole)
 const draw=drawFeatures(hole,board,rank)
 const drawName=draw.flush&&draw.straightOuts?'straight and flush draws':draw.flush?'flush draw':draw.straightOuts>8?'wrap draw':draw.straightOuts?'straight draw':null
 const nums='23456789TJQKA'
 const top=Math.max(-1,...board.map(c=>nums.indexOf(c[0])+2))
 const set=rank===3&&made!.hole.every(c=>nums.indexOf(c[0])+2===made!.rank[1])
 const name=made?(set?(made.rank[1]===top?'top set':'set'):rank===3?'trips':made.category.toLowerCase()):pre?.aces===2?(pre.suitedness==='Double-suited'?'double-suited aces':'pair of aces'):pre?.rundown?(pre.suitedness==='Double-suited'?'double-suited rundown':'connected rundown'):pre?.suitedness==='Double-suited'?'double-suited hand':null
 const nuts=board.length>=3?boardNuts(board):null
 const isNuts=!!made&&!!nuts&&compareRanks(made.rank,nuts.rank)===0
 const texture=boardTexture(board),drawBoard=board.length<5&&board.length>=3&&(texture[1]!=='Rainbow'||texture[2]==='Straight possible')
 return {rank,name,drawName,isNuts,drawBoard}
}

/** One educational preference over the same legal evaluated actions.
 * The reason is a poker interpretation, not proof of what made a simulated hand fold. */
export function pokerAdvice(state:BettingState,hole:CardCode[],board:CardCode[],rows:ExplainableEstimate[],equity?:number):PokerAdvice|null{
 const legal=actorLegal(state)
 if(!legal||!rows.length)return null
 const valid=(r:ActionEstimate)=>Number.isFinite(r.ev)&&Number.isFinite(r.margin)&&r.margin>=0&&Number.isFinite(r.effectiveSamples)&&r.effectiveSamples>=20&&(
  (r.action===(legal.check?'check':'call')&&r.risk===legal.call)||
  (r.action===legal.aggressive&&legal.min!==null&&legal.max!==null&&Number.isSafeInteger(r.risk)&&r.risk>=legal.min&&r.risk<=legal.max)
 )
 if(!rows.every(valid)||!rows.some(r=>r.action===(legal.check?'check':'call')&&r.risk===legal.call))return null
 const candidates=actionCandidates(rows).sort((a,b)=>b.ev-a.ev||a.risk-b.risk)
 const choice=candidates[0],other=candidates[1],clear=recommendAction(rows)
 const best=rows.find(r=>r.action===choice.action&&r.risk===choice.risk)
 const comparison=other&&rows.find(r=>r.action===other.action&&r.risk===other.risk)
 const lowSamples=rows.some(r=>r.effectiveSamples<200)
 const forcedCheck=rows.length===1&&choice.action==='check'&&legal.min===null
 const confidence=clear||forcedCheck?'favored':'tentative'
 const {rank,name,drawName,isNuts,drawBoard}=handFacts(hole,board)
 const holding=isNuts&&name?'your '+name+' (the nuts)':isNuts?'the nuts':name?'your '+name:'your hand'
 const strong=!!isNuts||(rank>=2&&(equity!==undefined?equity>=.45:rank>=3))
 const future=board.length<5,next=board.length===3?'turn':board.length===4?'river':'flop'
 const closes=choice.action==='check'&&playAction(state,state.actorId!,'check').actorId===null
 const free=closes?'see the '+next+' for free':'possibly see the '+next+' for free if everyone checks'
 const foldGain=(best?.branchEV.uncontested??0)-(comparison?.branchEV.uncontested??0)
 const contestedGain=(best?.branchEV.contested??0)-(comparison?.branchEV.contested??0)
 const pressure=!!best&&best.allFold>=.15&&foldGain>0&&foldGain>=contestedGain
 const canGetCalls=!!best&&best.responses.some(r=>r.reached*r.call>=.2)
 const headsUpResponse=best?.responses.length===1&&!lowSamples&&(best.responses[0].effectiveSamples??0)>=200?best.responses[0]:undefined
 let reason:string
 if(choice.action==='fold'){
  reason=drawName?'Your '+drawName+' can improve, but continuing at this price is not attractive in the model. Save your chips.':holding==='your hand'?'Continuing at this price is not attractive in the model. Save your chips for a better spot.':'Even with '+holding+', continuing at this price is not attractive in the model. Save your chips.'
 }else if(choice.action==='check'){
  if(forcedCheck)reason=future?'No bet is available; check and keep your chips in play.':'No bet is available; check and let the hand reach showdown.'
  else if(future&&drawName)reason=!closes&&headsUpResponse&&headsUpResponse.reached*(headsUpResponse.check??0)>=.65?'Check with your '+drawName+' to keep the pot small. The model expects this opponent to check often, so a free card is possible.':'Check '+(closes?'behind ':'')+'with your '+drawName+' to control the pot and '+free+'.'
  else if(!future&&closes)reason='Check behind and take '+holding+' to showdown without putting in more money.'
  else if(strong)reason='Checking '+(closes?'behind ':'')+'keeps the pot under control with '+holding+'; '+(closes&&future?'you can reassess on the next street.':'you can react to further betting rather than build a larger pot now.')
  else reason='Checking keeps the pot small with '+holding+'. '+(future?(closes?'See the '+next+' for free.':'You may get another card without paying for it.'):'You can avoid making a thin value bet.')
 }else if(choice.action==='call'){
  const actor=state.players.find(p=>p.id===state.actorId)!
  if(isNuts)reason='You have the nuts right now. '+(choice.risk===actor.remaining?'Call all-in to contest the pot you can win.':'Call to stay in for showdown without committing more to a raise.')+(future?' Reassess if the board changes.':'')
  else if(drawName&&future)reason='Call with your '+drawName+' to stay in the hand at this price. Completing the draw does not guarantee a win.'
  else reason='Call with '+holding+' rather than build a bigger pot by raising. '+(future?'Keep your options open for the next street.':'You can win at showdown without needing to turn the hand into a bluff.')
 }else if(board.length<3){
  reason=pressure?'Raise to put pressure on players still in the hand and potentially win the pot now. '+(name?'Your '+name+' can still make strong hands if called.':'You still have four cards to work with if called.'):name?'Raise to build a pot with your '+name+' and put pressure on the other players.':'Raise to put pressure on the other players and take the initiative.'
 }else if(strong&&canGetCalls&&contestedGain>0&&!pressure){
  reason='Bet for value with '+holding+'. '+(headsUpResponse&&headsUpResponse.reached*headsUpResponse.call>=.65?'The model expects this opponent to call often; look for value from worse hands.':drawBoard?'Make draws pay to continue, and look for calls from worse hands.':'Look for calls from worse hands.') 
  if(choice.action==='raise')reason=reason.replace(/^Bet/,'Raise')
 }else if(pressure){
  reason=(choice.action==='raise'?'This raise':'This bet')+' puts pressure on opponents and can win the pot without a showdown. '+(drawName?'Your '+drawName+' gives you ways to improve if called.':drawBoard?'Draws have to pay to keep playing.':isNuts?'You also have the nuts if called.':strong?'Your made hand can still win if called.':'Avoid assuming a call means you are ahead.')
 }else if(drawName&&future&&!strong){
  reason='Use your '+drawName+' as a semi-bluff: apply pressure now, with a chance to improve if called.'
 }else if(strong){
  reason=(choice.action==='raise'?'Raise':'Bet')+' with '+holding+' to seek value from worse hands.'+(drawBoard?' This also makes draws pay to continue.':'')
 }else{
  reason=(choice.action==='raise'?'Raise':'Bet')+' to put pressure on opponents'+(name?' with '+holding:'')+'. Be prepared for stronger hands to continue.'
 }
 return {choice,confidence,...pokerActionLabel(state,choice),reason,lowSamples}
}
