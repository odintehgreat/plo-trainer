export const CARD_RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const
export const CARD_SUITS = ['s', 'h', 'd', 'c'] as const

export type CardSuit = (typeof CARD_SUITS)[number]
export type CardCode = `${(typeof CARD_RANKS)[number]}${CardSuit}`

export const SUIT_SYMBOL: Record<(typeof CARD_SUITS)[number], string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
}

export function cardColor(suit: CardSuit, fourColor: boolean) {
  if (fourColor) {
    return { s: 'black', h: 'red', d: 'blue', c: 'green' }[suit]
  }
  return suit === 'h' || suit === 'd' ? 'red' : 'black'
}
