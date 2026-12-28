import {pot,type BettingState} from './betting.ts'
import {actorLegal} from './bots.ts'

/** Poker sizing means a fraction of the pot AFTER calling, plus the call itself.
 * Values are additional chips, not raise-to amounts. */
export function potSizingPresets(state:BettingState){
 const legal=actorLegal(state)
 if(!legal||legal.min===null||legal.max===null)return []
 const min=legal.min,max=legal.max
 return [{label:'Min',target:min},...([['⅓ pot',1/3],['½ pot',.5],['⅔ pot',2/3],['Pot / max',1]] as const).map(([label,fraction])=>({label,target:legal.call+Math.round((pot(state)+legal.call)*fraction)}))].map(({label,target})=>({label,amount:Math.min(max,Math.max(min,target)),clamped:target<min||target>max}))
}
