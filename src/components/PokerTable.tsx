import type { analyzeBoard } from '../engine/analyzeBoard'
import { bestMadeHand } from '../engine/madeHand'
import type { CardCode } from '../engine/cards'
import { position, seatName, type CardTarget, type Scenario, type Seat } from '../engine/scenario'
import { PlayingCard } from './PlayingCard'

interface Props {
  scenario: Scenario
  target: CardTarget | null
  fourColor: boolean
  selectedId: number
  drawCards?: CardCode[]
  intelligence: ReturnType<typeof analyzeBoard>
  onTarget: (target: CardTarget) => void
  onSelectSeat: (id: number) => void
}

export function PokerTable({ scenario, target, fourColor, selectedId, drawCards, intelligence, onTarget, onSelectSeat }: Props) {
  const { seats, board } = scenario
  const knownBoard = board.filter((card): card is CardCode => card !== null)
  const made = seats.map(seat => bestMadeHand(seat.cards.filter((card): card is CardCode => card !== null), knownBoard))
  const selectedMade = made[seats.findIndex(seat => seat.id === selectedId)]
  const topCount = Math.ceil((seats.length - 1) / 2)
  const top = seats.slice(1, 1 + topCount)
  const bottom = [seats[0], ...seats.slice(1 + topCount).reverse()]
  function renderSeat(seat: Seat) {
    const index = seats.indexOf(seat)
    const name = seatName(scenario, seat.id)
    const hero = seat.id === scenario.heroId
    const count = seat.cards.filter(Boolean).length
    return (
      <div className={`seat${hero ? ' seat-is-hero' : ''}`} key={seat.id} data-seat={seat.id}>
        <button className="seat-label" type="button" onClick={() => onSelectSeat(seat.id)} title="Select seat for editing">
          <span className={`seat-avatar${hero ? ' hero-avatar' : ''}`}>{hero ? 'H' : index + 1}</span>
          <span className="seat-name">{name}</span>
          <span className="seat-position">{position(scenario, seat.id)}</span>
        </button>
        <div className="hole-cards">
          {seat.cards.map((card, slot) => (
            <PlayingCard key={slot} card={card} fourColor={fourColor}
              selected={target?.type === 'hole' && target.seatId === seat.id && target.index === slot}
              highlighted={seat.id === selectedId && card !== null && (drawCards ? drawCards.includes(card) : !!selectedMade?.hole.includes(card))}
              label={`${name} card ${slot + 1}`}
              onClick={() => onTarget({ type: 'hole', seatId: seat.id, index: slot })} />
          ))}
        </div>
        <div className={`hand-badge${hero ? ' hero-hand-badge' : ''}`}>
          {made[index]?.category ?? (count === 0 ? 'Random hand' : count < 4 ? `${count}/4 known · rest random` : 'Known hand')}
        </div>
        {intelligence?.statuses[index] && <div className="nut-status">{intelligence.statuses[index]}</div>}
      </div>
    )
  }

  return (
    <section className="table-section" aria-label="Poker table">
      <div className="table-meta">
        <span><i className="live-dot" /> {seats.length}-PLAYER PLO</span>
        <span>OMAHA · POT LIMIT</span>
      </div>
      <div className={`felt-table${seats.length > 2 ? ' multiway-table' : ''}`}>
        <div className="felt-inner">
          <div className="seat-band">{top.map(renderSeat)}</div>
          <div className="board-area">
            <div className="board-label">COMMUNITY CARDS</div>
            {intelligence && <div className="board-intelligence">{intelligence.texture.join(" · ")}<br />Board nuts: {intelligence.theoretical.category} ({intelligence.theoretical.hole.join(" ")})</div>}
            <div className="community-cards">
              {board.map((card, index) => (
                <PlayingCard key={index} card={card} fourColor={fourColor}
                  selected={target?.type === 'board' && target.index === index}
                  highlighted={card !== null && (drawCards ? drawCards.includes(card) : !!selectedMade?.board.includes(card))}
                  label={`Community card ${index + 1}`}
                  onClick={() => onTarget({ type: 'board', index })} compact />
              ))}
            </div>
          </div>
          <div className="seat-band">{bottom.map(renderSeat)}</div>
        </div>
      </div>
      <div className="table-caption">
        <span>Choose a card slot to edit it. Empty hands are random.</span>
        {selectedMade && !drawCards && <span> · {seatName(scenario, selectedId)}: {selectedMade.category}. Highlighted: exactly two hole cards and three board cards.</span>}
      </div>
    </section>
  )
}
