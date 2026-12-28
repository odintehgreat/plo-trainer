import type {ManualHand} from './manualHand.ts'
import type {Scenario} from './scenario.ts'
import type {BotMove} from './bots.ts'
import type {ActionInference,ActionObservation} from './actionPolicy.ts'
export function publicEquityScenario(hand:ManualHand,id:number):Scenario{
 const live=new Set(hand.betting.players.filter(p=>!p.folded).map(p=>p.id))
 return {...hand.scenario,heroId:id,dealerId:id,deadCards:[],seats:hand.scenario.seats.filter(s=>live.has(s.id)).map(s=>({id:s.id,cards:s.id===id?[...s.cards]:[null,null,null,null]}))}
}
export function callEV(equity:number,pot:number,call:number){
 if(!Number.isFinite(equity)||equity<0||equity>1||pot<0||call<0)throw Error('Invalid EV inputs')
 return equity*(pot+call)-call
}

/** Ordered evidence contains only public bot observations, never actual opponent holdings. */
export function publicActionInference(hand:ManualHand,view:Scenario,history:BotMove[]):ActionInference{
 const id=view.heroId
 const observations=(seat:number)=>history.filter(m=>m.id===seat&&seat!==id).map(m=>m.observation).filter((o):o is ActionObservation=>!!o)
 return {live:view.seats.map(s=>observations(s.id)),folded:hand.betting.players.filter(p=>p.folded&&p.id!==id).map(p=>observations(p.id))}
}
