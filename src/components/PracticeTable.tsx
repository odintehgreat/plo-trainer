import {cardColor,SUIT_SYMBOL,type CardCode,type CardSuit} from '../engine/cards'
import {position,seatName} from '../engine/scenario'
import {pot} from '../engine/betting'
import {visiblePracticeCards} from '../engine/practiceView'
import type {ManualHand} from '../engine/manualHand'
import type {BotMove} from '../engine/bots'
function Face({card,hidden=false}:{card:CardCode|null;hidden?:boolean}){
 const suit=card?.slice(-1) as CardSuit|undefined
 return <span className={'playing-card practice-card'+(hidden?' practice-back':!card?' card-empty':'')} aria-label={hidden?'Hidden card':card??'Undealt card'}>{card&&!hidden&&suit?<span className={'card-face '+cardColor(suit,true)}><strong>{card.slice(0,-1)}</strong><span>{SUIT_SYMBOL[suit]}</span></span>:hidden?'◆':''}</span>
}
export function PracticeTable({hand,history,manual}:{hand:ManualHand;history:BotMove[];manual:boolean}){
 const {scenario,betting,result}=hand
 const hero=scenario.heroId
 const index=betting.players.findIndex(p=>p.id===hero)
 const ordered=[...betting.players.slice(index+1),...betting.players.slice(0,index)]
 const split=Math.ceil(ordered.length/2)
 function seat(p:typeof betting.players[number]){
 const active=!result&&betting.actorId===p.id
 const last=history.filter(m=>m.id===p.id&&m.street===betting.street).at(-1)
 const final=result?.players.find(q=>q.id===p.id)
 const cards=visiblePracticeCards(hand,p.id,manual)
 return <div key={p.id} className={'practice-seat'+(active?' practice-active':'')+(p.folded?' practice-folded':'')} aria-current={active?'true':undefined}>
 <div className="practice-seat-title"><strong>{seatName(scenario,p.id)}</strong> <span>{position(scenario,p.id)}</span>{p.id===scenario.dealerId&&<b className="practice-dealer" aria-label="Dealer">D</b>}</div>
 <div className="hole-cards">{cards.map((c,i)=><Face key={i} card={c} hidden={!c}/>)}</div>
 <div>{final?.stack??p.remaining} chips · {p.folded?'Folded':active?'To act':p.remaining===0&&!result?'All-in':last?last.action+' '+(last.amount||''):''}</div>
 <div className="practice-contribution">{final?'Won '+final.payout:'In pot '+p.total}</div></div>
 }
 return <section className="table-section practice-table" aria-label="Live practice poker table"><div className="table-meta"><span>{scenario.seats.length}-PLAYER PLO</span><span>{betting.street}</span></div><div className="felt-table"><div className="felt-inner">
 <div className="seat-band">{ordered.slice(0,split).map(seat)}</div>
 <div className="board-area"><div className="board-label">{result?'HAND COMPLETE':betting.street}</div><div className="community-cards">{scenario.board.map((c,i)=><Face key={i} card={c}/>)}</div><div className="pot-label">POT <strong>{pot(betting)}</strong></div></div>
 <div className="seat-band">{ordered.slice(split).map(seat)}</div><div className="seat-band practice-hero">{seat(betting.players[index])}</div>
 </div></div></section>
}
