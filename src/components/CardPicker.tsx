import { CARD_RANKS, CARD_SUITS, cardColor, SUIT_SYMBOL, type CardCode } from '../engine/cards'

interface CardPickerProps {
  blockedCards: CardCode[]
  allowedCard: CardCode | null | undefined
  fourColor: boolean
  onChoose: (card: CardCode) => void
  enabled: boolean
}

export function CardPicker({
  blockedCards,
  allowedCard,
  fourColor,
  onChoose,
  enabled,
}: CardPickerProps) {
  return (
    <div className="card-picker" aria-label="52-card picker">
      {CARD_RANKS.map((rank) => (
        <div className="picker-row" key={rank}>
          {CARD_SUITS.map((suit) => {
            const card = `${rank}${suit}` as CardCode
            const disabled = blockedCards.includes(card) && card !== allowedCard
            return (
              <button
                className={`picker-card ${cardColor(suit, fourColor)}${disabled ? ' picker-card-disabled' : ''}`}
                type="button"
                key={card}
                aria-label={`${rank}${SUIT_SYMBOL[suit]}${disabled ? ', already assigned' : ''}`}
                disabled={disabled || !enabled}
                onClick={() => onChoose(card)}
              >
                <span>{rank}</span>
                <span>{SUIT_SYMBOL[suit]}</span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
