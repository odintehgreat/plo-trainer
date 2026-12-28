import {pot,type BettingState} from './betting.ts'
export type ChipUnit='chips'|'bb'
export function displayChips(value:number,bigBlind:number,unit:ChipUnit,precision=2){
 if(unit==='chips'||!Number.isFinite(value)||bigBlind<=0)return String(Number(value.toFixed(precision)))
 const bb=value/bigBlind
 // Do not round nonzero tiny chip amounts to zero.
 return (bb!==0&&Math.abs(bb)<.01?bb.toPrecision(2):String(Number(bb.toFixed(precision))))+' BB'
}
/** Current remaining effective stack divided by current total committed pot.
 * Excludes folded and all-in opponents from future-betting SPR range. */
export function stackPotRatios(state:BettingState,id:number){
 const hero=state.players.find(p=>p.id===id),total=pot(state)
 if(!hero||hero.folded||hero.remaining<=0||total<=0)return []
 return state.players.filter(p=>p.id!==id&&!p.folded&&p.remaining>0).map(p=>({id:p.id,effective:Math.min(hero.remaining,p.remaining),spr:Math.min(hero.remaining,p.remaining)/total}))
}
