import type {ManualHand} from '../engine/manualHand.ts'
import {sidePots,type SidePot} from '../engine/settlement.ts'
/** Only swept chips occupy central piles. The total pot label includes the
 * current street, which is already represented by seat-local wagers.
 * Once settled, use the authoritative award amounts without exposing winners.
 */
export function centralPots(hand:ManualHand):SidePot[]{
 if(hand.result)return hand.result.awards.map(({amount,eligible})=>({amount,eligible}))
 return sidePots({...hand.betting,players:hand.betting.players.map(p=>({...p,total:p.total-p.street}))})
}
