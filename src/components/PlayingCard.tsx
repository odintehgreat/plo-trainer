import { cardColor, SUIT_SYMBOL, type CardCode, type CardSuit } from '../engine/cards'

interface PlayingCardProps {
  card: CardCode | null
  fourColor: boolean
  selected: boolean
  label: string
  onClick: () => void
  compact?: boolean
  highlighted?: boolean
}

export function PlayingCard({
  card,
  fourColor,
  selected,
  label,
  onClick,
  compact = false,
  highlighted = false,
}: PlayingCardProps) {
  const rank = card?.slice(0, -1)
  const suit = card?.slice(-1) as CardSuit | undefined

  return (
    <button
      className={`playing-card${compact ? ' card-compact' : ''}${selected ? ' card-selected' : ''}${card ? '' : ' card-empty'}${highlighted ? ' card-made-hand' : ''}`}
      type="button"
      aria-label={card ? `${label}: ${rank}${SUIT_SYMBOL[suit!]}` : `${label}: empty`}
      aria-pressed={selected}
      title={highlighted ? 'Used in selected player’s best made hand' : undefined}
      onClick={onClick}
    >
      {card && suit ? (
        <span className={`card-face ${cardColor(suit, fourColor)}`}>
          <strong>{rank}</strong>
          <span>{SUIT_SYMBOL[suit]}</span>
        </span>
      ) : (
        <span className="empty-mark">+</span>
      )}
    </button>
  )
}
