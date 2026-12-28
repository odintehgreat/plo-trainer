import {useState} from 'react'
import {winningCombination} from '../engine/showdownView'
import {cardColor,SUIT_SYMBOL,type CardCode,type CardSuit} from '../engine/cards'
import {position,seatName} from '../engine/scenario'
import {pot} from '../engine/betting'
import {visiblePracticeCards} from '../engine/practiceView'
import type {ManualHand} from '../engine/manualHand'
import type {BotMove} from '../engine/bots'
function Face({card,hidden=false,highlight=false}:{card:CardCode|null;hidden?:boolean;highlight?:boolean}){
 const suit=card?.slice(-1) as CardSuit|undefined
 return <span className={'playing-card practice-card'+(hidden?' practice-back':!card?' card-empty':'')+(highlight?' practice-winning-card':'')} role="img" aria-label={hidden?'Hidden card':(card??'Undealt card')+(highlight?' · winning combination':'')}>{card&&!hidden&&suit?<span className={'card-face '+cardColor(suit,true)}><strong>{card.slice(0,-1)}</strong><span>{SUIT_SYMBOL[suit]}</span></span>:hidden?'◆':''}</span>
}
export function PracticeTable({hand,history,manual,focusId}:{hand:ManualHand;history:BotMove[];manual:boolean;focusId?:number}){
 const {scenario,betting,result}=hand
 const [selectedWinner,setSelectedWinner]=useState<number|null>(null)
 const winners=[...new Set(result?.awards.flatMap(a=>a.winners)??[])]
 const winner=winners.includes(selectedWinner??-1)?selectedWinner:winners[0]
 const combination=winner==null?null:winningCombination(hand,winner)
 const latest=history.at(-1)
 const hero=scenario.heroId
 const index=betting.players.findIndex(p=>p.id===hero)
 const ordered=[...betting.players.slice(index+1),...betting.players.slice(0,index)]
 const split=Math.ceil(ordered.length/2)
 function seat(p:typeof betting.players[number]){
 const active=!result&&betting.actorId===p.id
 const last=history.filter(m=>m.id===p.id&&m.street===betting.street).at(-1)
 const won=winners.includes(p.id)
 const final=result?.players.find(q=>q.id===p.id)
 const cards=visiblePracticeCards(hand,p.id,manual)
 return <div key={p.id} className={'practice-seat'+(active?' practice-active':'')+(p.folded?' practice-folded':'')+(won?' practice-winner':'')+(!result&&focusId===p.id?' practice-focus':'')} role="group" aria-label={seatName(scenario,p.id)+", "+position(scenario,p.id)+(active?", to act":"")+(p.folded?", folded":"")} aria-current={active?'true':undefined}>
 <div className="practice-seat-title"><strong>{seatName(scenario,p.id)}</strong> <span>{position(scenario,p.id)}</span>{p.id===scenario.dealerId&&<b className="practice-dealer" aria-label="Dealer">D</b>}</div>
 <div className="hole-cards">{cards.map((c,i)=><Face key={i} card={c} hidden={!c} highlight={!!c&&winner===p.id&&!!combination?.hole.includes(c)}/>)}</div>
 <div>{final?.stack??p.remaining} chips · {p.folded?'Folded':active?'To act':p.remaining===0&&!result?'All-in':last?last.action+' '+(last.amount||''):''}</div>
 {won&&<button type="button" className="practice-winner-select" aria-pressed={winner===p.id} onClick={()=>setSelectedWinner(p.id)}>{winningCombination(hand,p.id)?.category??'Wins uncontested'} · {final?.payout} chips</button>}
 {latest?.id===p.id&&!result&&<span key={history.length} className="practice-action-flash">{latest.action} {latest.amount||''}</span>}
 <div className="practice-contribution">{final?'Won '+final.payout:'In pot '+p.total}</div></div>
 }
 return <section className="table-section practice-table" data-seats={scenario.seats.length} aria-label="Live practice poker table"><div className="table-meta"><span>{scenario.seats.length}-PLAYER PLO</span><span>{betting.street}</span></div><div className="felt-table"><div className="felt-inner">
 <div className="seat-band">{ordered.slice(0,split).map(seat)}</div>
 <div className="board-area"><div className="board-label">{result?'HAND COMPLETE':betting.street}</div><div className="community-cards">{scenario.board.map((c,i)=><Face key={i+':'+c} card={c} highlight={!!c&&!!combination?.board.includes(c)}/>)}</div><div className="pot-label">{result?'AWARDED':'POT'} <strong key={pot(betting)} className="practice-pot-pulse">{pot(betting)}</strong></div>{result&&<div className="practice-awards">{result.awards.map((a,i)=><div key={i}>{i?'Side pot '+i:'Main pot'} · {a.amount} → {a.winners.map(id=>seatName(scenario,id)).join(', ')}</div>)}</div>}</div>
 <div className="seat-band">{ordered.slice(split).map(seat)}</div><div className="seat-band practice-hero">{seat(betting.players[index])}</div>
 </div></div></section>
}
