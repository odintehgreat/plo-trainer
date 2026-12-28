import type {ManualHand} from './manualHand.ts'
export function visiblePracticeCards(hand:ManualHand,id:number,manual=false){
 const player=hand.betting.players.find(p=>p.id===id)
 const reveal=manual||id===hand.scenario.heroId||!!hand.result&&!player?.folded&&hand.betting.players.filter(p=>!p.folded).length>1
 return reveal?hand.scenario.seats.find(s=>s.id===id)?.cards??[]:[null,null,null,null]
}
