import type {ManualHand} from './manualHand.ts'
import type {Scenario} from './scenario.ts'
export function publicEquityScenario(hand:ManualHand,id:number):Scenario{
 const live=new Set(hand.betting.players.filter(p=>!p.folded).map(p=>p.id))
 return {...hand.scenario,heroId:id,dealerId:id,deadCards:[],seats:hand.scenario.seats.filter(s=>live.has(s.id)).map(s=>({id:s.id,cards:s.id===id?[...s.cards]:[null,null,null,null]}))}
}
export function callEV(equity:number,pot:number,call:number){
 if(!Number.isFinite(equity)||equity<0||equity>1||pot<0||call<0)throw Error('Invalid EV inputs')
 return equity*(pot+call)-call
}
