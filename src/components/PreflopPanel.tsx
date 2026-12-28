import { analyzePreflop } from '../engine/preflop'
import { SUIT_SYMBOL, type CardCode } from '../engine/cards'
export function PreflopPanel({hole}:{hole:CardCode[]}){
 const info=analyzePreflop(hole)
 if(!info)return null
 return <div className="preflop-analysis">
 <p><strong>{info.rankPattern} · {info.suitedness}{info.rundown?' · Rundown':''}{info.wheelConnected?' · Wheel-connected':''}</strong></p>
 <p>Rank gaps (high to low): {info.gaps.join(' / ')||'None'} · Straight-compatible distinct rank pairs: {info.straightPairs}</p>
 <p>Broadway cards (T–A): {info.broadwayCards}/4 · Aces: {info.aces}</p>
 <p>Suit groups: {info.suits.map(s=>SUIT_SYMBOL[s.suit]+' × '+s.count+(s.ace&&s.count>=2?' (ace-high flush potential)':'')).join(' · ')}</p>
 <p>Connectivity and suitedness describe potential, not a preflop equity score. Exactly two hole cards must be used; extra cards of the same suit reduce available flush cards.</p>
 </div>
}
