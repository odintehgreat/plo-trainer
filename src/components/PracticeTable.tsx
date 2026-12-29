import {showdownTimeline} from '../engine/showdownTimeline'
import type {HudRow} from '../engine/hudStats'
import type {BotOverrides,BotStyle} from '../engine/bots'
import {profileFor} from '../engine/bots'
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {findDraws} from '../engine/draws'
import {bestMadeHand} from '../engine/madeHand'
import {winningCombination,showdownOrder} from '../engine/showdownView'
import {cardColor,SUIT_SYMBOL,type CardCode,type CardSuit} from '../engine/cards'
import {position,seatName} from '../engine/scenario'
import {pot} from '../engine/betting'
import {visiblePracticeCards} from '../engine/practiceView'
import type {ManualHand} from '../engine/manualHand'
import type {BotMove} from '../engine/bots'
import {wagerChipCount} from './wagerChips'
import {tableSeatPlacement} from './tableLayout'
import {collectedWagers,COLLECTION_MS} from './wagerCollection'
import {centralPots} from './potPresentation'
import {useChipDisplay} from './ChipDisplayContext'
function Face({card,hidden=false,highlight=false,delay=0}:{card:CardCode|null;hidden?:boolean;highlight?:boolean;delay?:number}){
 const suit=card?.slice(-1) as CardSuit|undefined
 return <span className={'playing-card practice-card'+(hidden?' practice-back':!card?' card-empty':'')+(highlight?' practice-winning-card':'')} style={{animationDelay:delay+'ms'}} role="img" aria-label={hidden?'Hidden card':(card??'Undealt card')+(highlight?' · winning combination':'')}>{card&&!hidden&&suit?<span className={'card-face '+cardColor(suit,true)}><strong>{card.slice(0,-1)}</strong><span>{SUIT_SYMBOL[suit]}</span></span>:hidden?<span className="card-back-mark" aria-hidden="true">♦</span>:''}</span>
}
function ChipPiles({amount,bigBlind}:{amount:number;bigBlind:number}){
 const count=wagerChipCount(amount,bigBlind)
 return <span className="wager-piles" aria-hidden="true">{Array.from({length:Math.ceil(count/4)},(_,pile)=><span key={pile} className="wager-pile">{Array.from({length:Math.min(4,count-pile*4)},(_,i)=><i key={i} className="wager-disc"/>)}</span>)}</span>
}
export function PracticeTable({hand,history,manual,focusId,animate=false,onRevealComplete,hud,style='Balanced',overrides={},responseFocusId,onResponseFocus}:{hand:ManualHand;history:BotMove[];manual:boolean;focusId?:number;animate?:boolean;onRevealComplete?:()=>void;hud?:Record<number,HudRow>;style?:BotStyle;overrides?:BotOverrides;responseFocusId?:number|null;onResponseFocus?:(id:number|null)=>void}){
 const {scenario,betting}=hand
 const {format,amount}=useChipDisplay(betting.bigBlind)
 const piles=centralPots(hand)
 const [potSelection,setPotSelection]=useState<{hand:ManualHand;index:number}|null>(null)
 const selectedPotIndex=potSelection?.hand===hand&&piles[potSelection.index]?potSelection.index:null
 const selectedPot=selectedPotIndex===null?null:piles[selectedPotIndex]
 const boardCount=scenario.board.filter(Boolean).length
 const previous=useRef(boardCount)
 const [reveal,setReveal]=useState(boardCount)
 const [showMade,setShowMade]=useState(false)
 const [drawKind,setDrawKind]=useState<'straight'|'flush'|null>(null)
 const tableRef=useRef<HTMLElement>(null)
 const callback=useRef(onRevealComplete)
 useEffect(()=>{callback.current=onRevealComplete},[onRevealComplete])
 useEffect(()=>{
 const before=previous.current;previous.current=boardCount
 if(!animate||!hand.result||boardCount-before<=1||window.matchMedia('(prefers-reduced-motion: reduce)').matches){const timer=window.setTimeout(()=>{setReveal(boardCount)},0);return ()=>window.clearTimeout(timer)}
 const timers:number[]=[]
 for(let n=Math.max(3,before+1);n<=boardCount;n++)timers.push(window.setTimeout(()=>{setReveal(n)},(n-Math.max(3,before+1)+1)*450))
 return ()=>timers.forEach(window.clearTimeout)
 },[boardCount,animate,hand.result])
 const delayed=animate&&!!hand.result&&reveal<boardCount
 const result=delayed?undefined:hand.result
 const displayHand=delayed?{...hand,result:undefined}:hand
 const heroMade=showMade&&!result?bestMadeHand(scenario.seats.find(s=>s.id===scenario.heroId)!.cards.filter((c):c is CardCode=>c!==null),scenario.board.slice(0,delayed?reveal:boardCount).filter((c):c is CardCode=>c!==null)):null

 const draws=useMemo(()=>drawKind&&!hand.result?findDraws(scenario.seats.find(s=>s.id===scenario.heroId)!.cards.filter((c):c is CardCode=>c!==null),scenario.board.filter((c):c is CardCode=>c!==null)): [],[drawKind,hand.result,scenario])
 const draw=draws.find(d=>d.kind===drawKind)
 const [selectedWinner,setSelectedWinner]=useState<number|null>(null)
 const winners=[...new Set(result?.awards.flatMap(a=>a.winners)??[])]
 const winner=winners.includes(selectedWinner??-1)?selectedWinner:winners[0]
 
 const latest=history.at(-1)
 const priorRound=useRef({betting,finished:!!hand.result,actions:history.length})
 const collections=useRef<(()=>void)[]>([])
 useLayoutEffect(()=>{
 const before=priorRound.current
 priorRound.current={betting,finished:!!hand.result,actions:history.length}
 const cancel=()=>{collections.current.forEach(f=>f());collections.current=[]}
 if(!animate||history.length<before.actions||window.matchMedia('(prefers-reduced-motion: reduce)').matches){cancel();return}
 const wagers=collectedWagers(before.betting,betting,before.finished,!!hand.result,history.length-before.actions)
 if(!wagers.length)return
 cancel()
 const root=tableRef.current,potNode=root?.querySelector('.pot-label')
 if(!root||!potNode)return
 const bounds=root.getBoundingClientRect(),end=potNode.getBoundingClientRect()
 for(const {id,amount} of wagers){
 const slot=root.querySelector('[data-wager-slot="'+id+'"]')
 if(!slot)continue
 const origin=slot.getBoundingClientRect()
 const pile=document.createElement('span')
 pile.className='practice-collect-pile wager-piles';pile.setAttribute('aria-hidden','true')
 const count=wagerChipCount(amount,betting.bigBlind)
 for(let i=0;i<Math.ceil(count/4);i++){
 const stack=document.createElement('span');stack.className='wager-pile'
 for(let j=0;j<Math.min(4,count-i*4);j++){const chip=document.createElement('i');chip.className='wager-disc';stack.appendChild(chip)}pile.appendChild(stack)
 }
 pile.style.left=(origin.left+origin.width/2-bounds.left)+'px';pile.style.top=(origin.top+origin.height/2-bounds.top)+'px'
 root.appendChild(pile)
 if(typeof pile.animate!=='function'){pile.remove();continue}
 const a=pile.animate([{transform:'translate(-50%,-50%)',opacity:1},{transform:'translate(-50%,-50%) translate('+(end.left+end.width/2-origin.left-origin.width/2)+'px,'+(end.top+end.height/2-origin.top-origin.height/2)+'px) scale(.6)',opacity:0}],{duration:COLLECTION_MS,easing:'ease-in-out',fill:'forwards'})
 a.onfinish=()=>pile.remove()
 collections.current.push(()=>{a.cancel();pile.remove()})
 }
 },[betting,hand.result,history.length,animate])
 useEffect(()=>()=>{collections.current.forEach(f=>f());collections.current=[]},[])

 const [shown,setShown]=useState<number[]>([])
 const order=useMemo(()=>showdownOrder(hand),[hand])
 const staged=!!result&&animate&&!manual&&order.length>0
 const ready=!staged||order.every(id=>shown.includes(id))
 const combination=ready&&winner!=null?winningCombination(hand,winner):null
 const [paidResult,setPaidResult]=useState<ManualHand['result']>(undefined)
 const paid=!!result&&(!animate||paidResult===result)
 useEffect(()=>{
 if(!result||!ready)return
 const timing=showdownTimeline(0,result.awards.length,animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches,COLLECTION_MS)
 const timer=window.setTimeout(()=>{setPaidResult(result);callback.current?.()},timing.completeMs)
 return ()=>window.clearTimeout(timer)
 },[result,ready,animate])
 useEffect(()=>{
 const timers:number[]=[]
 if(!staged||window.matchMedia('(prefers-reduced-motion: reduce)').matches){timers.push(window.setTimeout(()=>setShown(order),0))}
 else {timers.push(window.setTimeout(()=>setShown([]),0));order.forEach((id,i)=>timers.push(window.setTimeout(()=>setShown(prev=>[...prev,id]),(i+1)*300)))}
 return ()=>timers.forEach(window.clearTimeout)
 },[staged,order])
 useEffect(()=>{
 if(!result||!animate||(staged&&order.some(id=>!shown.includes(id)))||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const root=tableRef.current,potNode=root?.querySelector('.pot-label')
 if(!root||!potNode)return
 const bounds=root.getBoundingClientRect()
 const cleanup:(()=>void)[]=[]
 for(const [potIndex,award] of result.awards.entries())for(const id of award.winners){
 const target=root.querySelector('[data-seat-id="'+id+'"]');if(!target)continue
 const origin=(root.querySelector('[data-pot-index="'+potIndex+'"] .wager-piles')??potNode).getBoundingClientRect()
 const dest=target.getBoundingClientRect(),chip=document.createElement('span');chip.className='practice-travel-chip wager-disc';chip.dataset.awardPot=String(potIndex);chip.dataset.awardSeat=String(id);chip.setAttribute('aria-hidden','true');chip.style.left=(origin.left+origin.width/2-bounds.left)+'px';chip.style.top=(origin.top+origin.height/2-bounds.top)+'px';root.appendChild(chip)
 if(typeof chip.animate!=='function'){chip.remove();continue}
 const a=chip.animate([{transform:'translate(-50%,-50%)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1,offset:.1},{transform:'translate(-50%,-50%) translate('+(dest.left+dest.width/2-origin.left-origin.width/2)+'px,'+(dest.top+dest.height/2-origin.top-origin.height/2)+'px)',opacity:0}],{duration:650,delay:COLLECTION_MS+potIndex*350,easing:'ease-out',fill:'backwards'});a.onfinish=()=>chip.remove();cleanup.push(()=>{a.cancel();chip.remove()})
 }
 return ()=>cleanup.forEach(f=>f())
 },[result,animate,staged,order,shown])
 useEffect(()=>{
 if(!animate||!latest?.amount||hand.result||latest.street!==betting.street||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const root=tableRef.current,from=root?.querySelector('[data-seat-id="'+latest.id+'"]'),to=root?.querySelector('[data-wager-id="'+latest.id+'"]')??root?.querySelector('.pot-label')
 if(!root||!from||!to)return
 const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),r=root.getBoundingClientRect(),chip=document.createElement('span')
 chip.className='practice-travel-chip';chip.setAttribute('aria-hidden','true');chip.textContent='●';chip.style.left=(a.left+a.width/2-r.left)+'px';chip.style.top=(a.top+a.height/2-r.top)+'px';root.appendChild(chip)
 if(typeof chip.animate!=='function'){chip.remove();return}
 const animation=chip.animate([{transform:'translate(-50%,-50%)'},{transform:'translate('+ (b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px)',opacity:0}],{duration:400,easing:'ease-in'});animation.onfinish=()=>chip.remove();return ()=>{animation.cancel();chip.remove()}
 },[latest,animate,hand.result,betting.street])
 const hero=scenario.heroId
 const index=betting.players.findIndex(p=>p.id===hero)
 const ordered=[...betting.players.slice(index+1),...betting.players.slice(0,index)]
 const perimeter=[betting.players[index],...ordered]
 function wager(p:typeof betting.players[number]){
 if(hand.result||p.street<=0)return null
 return <div data-wager-id={p.id} className="inward-wager" role="img" aria-label={seatName(scenario,p.id)+" wager "+p.street+" chips"}>
 <ChipPiles amount={p.street} bigBlind={betting.bigBlind}/>
 <span className="wager-amount" data-chip-value={p.street} title={p.street+' chips'}>{format(p.street)}</span>
 </div>
 }
 function seat(p:typeof betting.players[number]){
 const active=!result&&betting.actorId===p.id
 const canFocus=!!onResponseFocus&&!manual&&!hand.result&&p.id!==hero&&!p.folded&&p.remaining>0
 const last=history.filter(m=>m.id===p.id&&m.street===betting.street).at(-1)
 const won=winners.includes(p.id)&&(!staged||order.every(id=>shown.includes(id)))
 const final=paid?result?.players.find(q=>q.id===p.id):undefined
 const cards=staged&&order.includes(p.id)&&!shown.includes(p.id)?[null,null,null,null]:visiblePracticeCards(displayHand,p.id,manual)
 const {gridRow,gridColumn,facing}=tableSeatPlacement(perimeter.length,perimeter.findIndex(q=>q.id===p.id))
 return <div key={p.id} className="practice-seat-unit" data-seat-unit={p.id} data-facing={facing} style={{gridRow,gridColumn}}><div data-seat-id={p.id} data-hero={p.id===hero} data-response-focused={canFocus&&responseFocusId===p.id?true:undefined} data-pot-eligible={selectedPot?.eligible.includes(p.id)?true:undefined} className={'practice-seat'+(active?' practice-active':'')+(p.folded?' practice-folded':'')+(won?' practice-winner':'')+(selectedPot?.eligible.includes(p.id)?' practice-pot-eligible':'')+(!result&&focusId===p.id?' practice-focus':'')} role="group" aria-label={seatName(scenario,p.id)+", "+position(scenario,p.id)+(active?", to act":"")+(p.folded?", folded":"")+(selectedPot?.eligible.includes(p.id)?", eligible for selected pot":"")} aria-current={active?'true':undefined}>
 <div className="practice-seat-title">{canFocus?<button type="button" className="seat-response-focus" aria-label={'Focus response coach on '+seatName(scenario,p.id)} aria-pressed={responseFocusId===p.id} onClick={()=>onResponseFocus(responseFocusId===p.id?null:p.id)}>{seatName(scenario,p.id)}</button>:<strong>{seatName(scenario,p.id)}</strong>} <span>{position(scenario,p.id)}</span>{p.id===scenario.dealerId&&<b className="mobile-dealer" aria-label="Dealer">D</b>}</div>
 {hud&&p.id!==hero&&<div className="practice-hud">{(['VPIP','PFR','Flop c-bet','Flop fold to c-bet'] as const).map((k,i)=>{const c=hud[p.id]?.[k],target=profileFor(style,overrides,p.id).targets?.[(['vpip','pfr','flopCbet','foldFlopCbet'] as const)[i]];return <span key={k}>{k}: {c?Math.round(100*c.hits/c.opportunities)+'% ('+c.opportunities+')':'—'}{target!==undefined?' / goal '+target+'%':''} </span>})}</div>}<div className="hole-cards">{cards.map((c,i)=><Face key={i+':'+(c??'hidden')} delay={animate?i*65:0} card={c} hidden={!c} highlight={!!c&&((winner===p.id&&!!combination?.hole.includes(c))||(p.id===hero&&(!!heroMade?.hole.includes(c)||!!draw?.hole.includes(c))))}/>)}</div>
 <div className="seat-stack"><strong data-chip-value={final?.stack??p.remaining} title={(final?.stack??p.remaining)+' chips'}>{format(final?.stack??p.remaining)}</strong><span>{p.folded?'Folded':active?'To act':p.remaining===0&&!result?'All-in':last?last.action+' '+(last.amount?format(last.amount):''):''}</span></div>
 {won&&<button type="button" className="practice-winner-select" aria-pressed={winner===p.id} onClick={()=>setSelectedWinner(p.id)}>{winningCombination(hand,p.id)?.category??'Wins uncontested'} · {amount(result?.players.find(q=>q.id===p.id)?.payout??0)}</button>}
 {latest?.id===p.id&&!result&&<span key={history.length} className="practice-action-flash">{latest.action} {latest.amount?format(latest.amount):''}</span>}
 </div><div className="practice-wager-slot" data-wager-slot={p.id}>{wager(p)}</div></div>
 }
 return <section ref={tableRef} className={'table-section practice-table'+(animate?' practice-motion':'')+(result?' practice-settled':'')} data-seats={scenario.seats.length} aria-label="Live practice poker table"><div className="table-meta"><span>{scenario.seats.length}-PLAYER PLO</span><span>{delayed?'All-in runout':betting.street}</span></div><div className="felt-table"><div className="felt-inner">
 <div className="perimeter-seats">{ordered.map(seat)}</div>
 <div className="board-area"><div className="board-label">{delayed?'ALL-IN RUNOUT':result?paid?'HAND COMPLETE':'SHOWDOWN':betting.street}</div><div className="community-cards">{scenario.board.map((c,i)=><Face key={i+':'+(delayed&&i>=reveal?null:c)} card={delayed&&i>=reveal?null:c} highlight={!!c&&(!delayed||i<reveal)&&(!!combination?.board.includes(c)||!!heroMade?.board.includes(c)||!!draw?.board.includes(c))}/>)}</div><div className="pot-label" title="Total pot, including wagers still in front of players">{result&&paid?'AWARDED':'POT'} <strong key={pot(betting)} className="practice-pot-pulse" data-chip-value={pot(betting)}>{format(pot(betting))}</strong></div>{piles.length>0&&<div className={'practice-pot-piles'+(result&&ready?' practice-awards':'')} role="group" aria-label={paid?'Awarded pots':'Collected pots'}>
 {piles.map((p,i)=><button type="button" className="practice-pot-pile" key={i} aria-pressed={selectedPotIndex===i} onClick={()=>setPotSelection(selectedPotIndex===i?null:{hand,index:i})} data-pot-index={i} data-pot-amount={p.amount} title={'Eligible: '+p.eligible.map(id=>seatName(scenario,id)).join(', ')}>
 <span className="pot-pile-name">{i?'Side pot '+i:'Main pot'}</span>{!paid&&<ChipPiles amount={p.amount} bigBlind={betting.bigBlind}/>}<strong title={p.amount+' chips'}>{format(p.amount)}</strong>
 {result&&ready&&<span className="pot-pile-winners">→ {result.awards[i].winners.map(id=>seatName(scenario,id)).join(', ')}</span>}
 </button>)}
 {selectedPot&&<p className="pot-eligibility-status" role="status">{selectedPotIndex?'Side pot '+selectedPotIndex:'Main pot'} eligible: {selectedPot.eligible.map(id=>seatName(scenario,id)).join(', ')}</p>}
 </div>}</div>
 <div className="practice-hero-anchor">{seat(perimeter[0])}</div>
 </div></div>{!result&&!delayed&&boardCount>=3&&<button type="button" aria-pressed={showMade} onClick={()=>setShowMade(v=>!v)}>{showMade?'Hide':'Highlight'} current made hand {heroMade?'· '+heroMade.category:''}</button>}{!hand.result&&[3,4].includes(boardCount)&&<div className="control-row"><button type="button" aria-pressed={drawKind==='straight'} onClick={()=>setDrawKind(v=>v==='straight'?null:'straight')}>Straight draw</button><button type="button" aria-pressed={drawKind==='flush'} onClick={()=>setDrawKind(v=>v==='flush'?null:'flush')}>Flush draw</button>{drawKind&&<p>{draw?draw.label+' · '+draw.outs.length+' next-card completions (not guaranteed winning outs)':'No direct '+drawKind+' draw'}</p>}</div>}</section>
}
