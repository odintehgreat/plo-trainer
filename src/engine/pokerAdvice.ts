import {actorLegal} from './bots.ts'
import {playAction,pot,type BettingState} from './betting.ts'
import {recommendAction,actionCandidates,type ActionEstimate} from './actionRecommendation.ts'
import type {ExplainableEstimate} from './decisionExplanation.ts'
import {bestMadeHand,compareRanks} from './madeHand.ts'
import {boardNuts,boardTexture} from './boardIntelligence.ts'
import {drawFeatures} from './posteriorRanges.ts'
import {analyzePreflop} from './preflop.ts'
import {aggressiveSizePreview} from './potSizing.ts'
import {observedOften,type OpponentContext,type Tendency} from './opponentContext.ts'
import type {CardCode} from './cards.ts'
import {strategicPreflopPreference} from './premiumPreflopAdvice.ts'
import {preflopReason} from './preflopReason.ts'
import {lateOpenPressure,pressurePreference} from './tableAdvice.ts'
import {preflopVillainAdvice} from './preflopVillainAdvice.ts'

export type PokerAdvice={choice:ActionEstimate;confidence:'favored'|'tentative'|'strategy';modelNote?:string;title:string;streetTotal?:number;reason:string;lowSamples:boolean}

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
export function pokerAdvice(state:BettingState,hole:CardCode[],board:CardCode[],rows:ExplainableEstimate[],equity?:number,opponents:OpponentContext={}):PokerAdvice|null{
 const legal=actorLegal(state)
 if(!legal||!rows.length)return null
 const premium=board.length===0?strategicPreflopPreference(state,hole,rows):null
 if(premium){
  const {choice,raw,modelClearlyAgrees,modelClearlyDisagrees,lowSamples,kind}=premium
  const reason=preflopVillainAdvice(state,hole,choice,rows,preflopReason(state,hole,choice),opponents)
  const modelNote=kind==='class'?'The estimates are close; this is a starting-hand strategy preference.':modelClearlyAgrees?undefined:modelClearlyDisagrees?'The simplified model distinctly prefers '+pokerActionLabel(state,raw).title.toLowerCase()+'; this is a strategic premium-hand preference.':lowSamples?'Standard preflop strategy; the model sample is too small to rank the choices reliably.':'Standard preflop strategy; the model does not clearly separate the sizes/actions.'
  return {choice,confidence:modelClearlyAgrees?'favored':'strategy',modelNote,...pokerActionLabel(state,choice),reason,lowSamples}
 }
 const valid=(r:ActionEstimate)=>Number.isFinite(r.ev)&&Number.isFinite(r.margin)&&r.margin>=0&&Number.isFinite(r.effectiveSamples)&&r.effectiveSamples>=20&&(
  (r.action===(legal.check?'check':'call')&&r.risk===legal.call)||
  (r.action===legal.aggressive&&legal.min!==null&&legal.max!==null&&Number.isSafeInteger(r.risk)&&r.risk>=legal.min&&r.risk<=legal.max)
 )
 if(!rows.every(valid)||!rows.some(r=>r.action===(legal.check?'check':'call')&&r.risk===legal.call))return null
 const tablePreference=state.street==='Preflop'?pressurePreference(state,hole,rows,opponents):null
 if(tablePreference)return {choice:tablePreference.choice,confidence:'strategy',modelNote:'Close estimates; table-aware strategic preference.',...pokerActionLabel(state,tablePreference.choice),reason:tablePreference.reason,lowSamples:false}
 const candidates=actionCandidates(rows).sort((a,b)=>b.ev-a.ev||a.risk-b.risk)
 const choice=candidates[0],other=candidates[1],clear=recommendAction(rows)
 const best=rows.find(r=>r.action===choice.action&&r.risk===choice.risk)
 const comparison=other&&rows.find(r=>r.action===other.action&&r.risk===other.risk)
 const lowSamples=rows.some(r=>r.effectiveSamples<200)
 const forcedCheck=rows.length===1&&choice.action==='check'&&legal.min===null
 const confidence=clear||forcedCheck?'favored':'tentative'
 if(state.street==='Preflop'&&board.length===0){
  const foldGain=(best?.branchEV.uncontested??0)-(comparison?.branchEV.uncontested??0)
  const contestedGain=(best?.branchEV.contested??0)-(comparison?.branchEV.contested??0)
  const foldPressure=!!best&&best.allFold>=.15&&foldGain>0&&foldGain>=contestedGain
  const table=lateOpenPressure(state,hole,rows,opponents)
  const reason=table&&choice.action!=='raise'?table.reason:preflopVillainAdvice(state,hole,choice,rows,preflopReason(state,hole,choice,foldPressure),opponents)
  return {choice,confidence,...pokerActionLabel(state,choice),reason,lowSamples}
 }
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
 // Only name a reached seat when the relevant model subset is sufficiently sampled.
 const supported=!lowSamples?(best?.responses??[]).filter(r=>(r.effectiveSamples??0)>=200):[]
 const frequent=(action:'check'|'fold'|'call')=>supported.filter(r=>r.reached*(r[action]??0)>=.65).sort((a,b)=>b.reached*(b[action]??0)-a.reached*(a[action]??0))[0]
 const drawFolder=supported.filter(r=>r.handEvidence&&r.handEvidence.drawEffectiveSamples>=200&&r.handEvidence.drawFoldRate>=.65&&r.handEvidence.drawFoldPath>=.15).sort((a,b)=>b.handEvidence!.drawFoldPath-a.handEvidence!.drawFoldPath)[0]
 const weakerCaller=supported.filter(r=>r.handEvidence&&r.handEvidence.callEffectiveSamples>=200&&r.handEvidence.worseAmongCalls>=.65&&r.handEvidence.worseCallPath>=.20).sort((a,b)=>b.handEvidence!.worseCallPath-a.handEvidence!.worseCallPath)[0]
 const checker=frequent('check'),folder=frequent('fold'),caller=frequent('call')
 const nameOf=(id:number)=>opponents[id]?.name??'this opponent'
 const observed=(id:number,action:Tendency)=>observedOften(opponents[id]?.observed[action])
 const checks=checker&&(best?.reraise??1)<=.35&&(opponents[checker.id]||headsUpResponse)
 const checkReason=checks&&checker?(observed(checker.id,'check')?nameOf(checker.id)+' has checked often in similar situations, and the model expects another check. A free card is possible.':'The model expects '+nameOf(checker.id)+' to check often, so a free card is possible.'):null
 let reason:string
 if(choice.action==='fold'){
  reason=drawName?'Your '+drawName+' can improve, but continuing at this price is not attractive in the model. Save your chips.':holding==='your hand'?'Continuing at this price is not attractive in the model. Save your chips for a better spot.':'Even with '+holding+', continuing at this price is not attractive in the model. Save your chips.'
 }else if(choice.action==='check'){
  if(forcedCheck)reason=future?'No bet is available; check and keep your chips in play.':'No bet is available; check and let the hand reach showdown.'
  else if(future&&drawName){
   const wager=rows.filter(r=>r.action==='bet').sort((a,b)=>b.ev-a.ev)[0]
   const resistant=wager&&wager.effectiveSamples>=200&&wager.responses.find(r=>opponents[r.id]&&(r.effectiveSamples??0)>=200&&r.reached*(r.call+r.raise)>=.75)
   reason=!closes&&checkReason?'Check with your '+drawName+' to keep the pot small. '+checkReason:resistant&&wager!.allFold<.25?'Check your '+drawName+' against '+nameOf(resistant.id)+'; the model expects frequent calls or raises. '+(closes?'Take a free card.':'Keep the pot small.') :'Check '+(closes?'behind ':'')+'with your '+drawName+' to control the pot and '+free+'.'
  }else if(!future&&closes)reason='Check behind and take '+holding+' to showdown without putting in more money.'
  else if(strong)reason='Checking '+(closes?'behind ':'')+'keeps the pot under control with '+holding+'; '+(closes&&future?'you can reassess on the next street.':'you can react to further betting rather than build a larger pot now.')
  else reason='Checking keeps the pot small with '+holding+'. '+(future?(closes?'See the '+next+' for free.':'You may get another card without paying for it.'):'You can avoid making a thin value bet.')
 }else if(choice.action==='call'){
  const actor=state.players.find(p=>p.id===state.actorId)!
  if(isNuts)reason='You have the nuts right now. '+(choice.risk===actor.remaining?'Call all-in to contest the pot you can win.':'Call to stay in for showdown without committing more to a raise.')+(future?' Reassess if the board changes.':'')
  else if(drawName&&future)reason='Call with your '+drawName+' to stay in the hand at this price. Completing the draw does not guarantee a win.'
  else reason='Call with '+holding+' rather than build a bigger pot by raising. '+(future?'Keep your options open for the next street.':'You can win at showdown without needing to turn the hand into a bluff.')
 }else if(isNuts||(strong&&canGetCalls&&contestedGain>0&&!pressure)){
  reason='Bet for value with '+holding+'. '+(weakerCaller&&opponents[weakerCaller.id]?(observed(weakerCaller.id,'call')?nameOf(weakerCaller.id)+' often calls in similar situations; the model expects calls from currently weaker hands.':'The model often has '+nameOf(weakerCaller.id)+' calling with a currently weaker hand.') :caller&&(opponents[caller.id]||headsUpResponse)?(observed(caller.id,'call')?nameOf(caller.id)+' often calls in similar situations, and the model expects frequent calls.':'The model expects '+nameOf(caller.id)+' to call often; look for value from worse hands.'):drawBoard?'Make draws pay to continue, and look for calls from worse hands.':'Look for calls from worse hands.')
  if(choice.action==='raise')reason=reason.replace(/^Bet/,'Raise')
 }else if(!drawFolder&&drawName&&future&&!strong&&headsUpResponse&&opponents[headsUpResponse.id]&&best!.allFold>=.35&&best!.ev>0){
  reason=(choice.action==='raise'?'Raise':'Bet')+' your '+drawName+' as a semi-bluff. The model expects '+nameOf(headsUpResponse.id)+' to fold often, and you can still improve if called.'
 }else if(pressure){
  const specific=drawFolder&&opponents[drawFolder.id]?' '+(observed(drawFolder.id,'fold')?nameOf(drawFolder.id)+' often folds in similar situations; the model predicts frequent folds with straight or flush draws.':'The model often has '+nameOf(drawFolder.id)+' folding straight or flush draws.'):folder&&opponents[folder.id]?' '+(observed(folder.id,'fold')?nameOf(folder.id)+' has folded often in similar situations, and the model expects frequent folds.':'The model expects '+nameOf(folder.id)+' to fold often.'):''
  reason=(choice.action==='raise'?'This raise':'This bet')+' puts pressure on opponents and can win the pot without a showdown.'+(specific||' '+(drawName?'Your '+drawName+' gives you ways to improve if called.':drawBoard?'Draws have to pay to keep playing.':isNuts?'You also have the nuts if called.':strong?'Your made hand can still win if called.':'Avoid assuming a call means you are ahead.'))
 }else if(drawName&&future&&!strong){
  reason='Use your '+drawName+' as a semi-bluff: apply pressure now, with a chance to improve if called.'
 }else if(strong){
  reason=(choice.action==='raise'?'Raise':'Bet')+' with '+holding+' to seek value from worse hands.'+(drawBoard?' This also makes draws pay to continue.':'')
 }else{
  reason=(choice.action==='raise'?'Raise':'Bet')+' to put pressure on opponents'+(name?' with '+holding:'')+'. Be prepared for stronger hands to continue.'
 }
 return {choice,confidence,...pokerActionLabel(state,choice),reason,lowSamples}
}
