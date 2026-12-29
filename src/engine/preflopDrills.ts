import {startBetting,playAction,pot,type Action} from './betting.ts'
import {actorLegal} from './bots.ts'
import {preflopHolding,preflopRaiseTier} from './preflopPolicy.ts'
import {preflopReason} from './preflopReason.ts'
import {position,type Scenario} from './scenario.ts'
import type {CardCode} from './cards.ts'
type PriorAction='fold'|'call'|'check'|'pot'
interface Drill {
 title:string;cards:CardCode[];players:number;hero:number;stackBB:number;line:PriorAction[]
 preferred:Action;steal?:boolean;opponent?:string
}
/** Curated teaching situations, not solver outputs. Every scripted prior
 * move is applied by the real pot-limit engine. Opponent cards stay unknown. */
export const preflopDrills:Drill[]=[
 {title:'Heads-up, first to act',cards:['As','Ah','Ks','Qh'],players:2,hero:1,stackBB:100,line:[],preferred:'raise'},
 {title:'Six-handed, early position',cards:['Ks','Qh','Js','Th'],players:6,hero:4,stackBB:100,line:[],preferred:'raise'},
 {title:'Button after two limps',cards:['8s','8h','5s','5c'],players:6,hero:1,stackBB:150,line:['call','call','fold'],preferred:'call'},
 {title:'Big blind, a pot-sized open',cards:['7s','6s','5h','4h'],players:2,hero:2,stackBB:100,line:['pot'],preferred:'call'},
 {title:'Early position, disconnected hand',cards:['Ks','9h','5d','2c'],players:6,hero:4,stackBB:100,line:[],preferred:'fold'},
 {title:'Big blind, a tight button opens',cards:['7s','7h','Jd','2c'],players:2,hero:2,stackBB:25,line:['pot'],preferred:'fold',opponent:'Tight opener; use caution against a strong opening range.'},
 {title:'Heads-up, a tight big blind',cards:['As','7s','4d','2c'],players:2,hero:1,stackBB:100,line:[],preferred:'raise',steal:true,opponent:'Big blind is known to fold too often to opens.'},
 {title:'Button facing a three-bet',cards:['As','Ah','Js','Th'],players:2,hero:1,stackBB:40,line:['pot','pot'],preferred:'raise'},
 {title:'Button facing a three-bet with low pairs',cards:['8s','8h','5d','5c'],players:2,hero:1,stackBB:25,line:['pot','pot'],preferred:'fold'},
 {title:'Big blind after a limp',cards:['Qs','9h','5d','2c'],players:2,hero:2,stackBB:100,line:['call'],preferred:'check'},
]
export function buildPreflopDrill(d:Drill){
 const scenario:Scenario={heroId:d.hero,dealerId:1,blinds:{small:1,big:2},board:Array(5).fill(null),seats:Array.from({length:d.players},(_,i)=>({id:i+1,stack:d.stackBB*2,cards:i+1===d.hero?[...d.cards]:Array(4).fill(null)}))}
 let state=startBetting(scenario)
 const history:{position:string;action:Action;amount:number}[]=[]
 for(const scripted of d.line){
  const legal=actorLegal(state),id=state.actorId
  if(!legal||id===null)throw Error('Drill action has no actor')
  const action=scripted==='pot'?legal.aggressive:scripted
  const risk=scripted==='pot'?legal.max:action==='call'?legal.call:0
  if(risk===null)throw Error('Drill cannot raise')
  history.push({position:position(scenario,id),action,amount:risk})
  state=playAction(state,id,action,risk)
 }
 const legal=actorLegal(state)
 if(!legal||state.actorId!==d.hero||state.street!=='Preflop')throw Error('Drill is not a hero preflop decision')
 const choices:{action:Action;risk:number;label:string}[]=[{action:'fold',risk:0,label:'Fold'},legal.check?{action:'check',risk:0,label:'Check'}:{action:'call',risk:legal.call,label:'Call '+legal.call+' chips'}]
 if(legal.max!==null){choices.push({action:legal.aggressive,risk:legal.max,label:'Raise to '+(state.players.find(p=>p.id===d.hero)!.street+legal.max)+' chips (pot/max)'});if(legal.min!==null&&legal.min!==legal.max)choices.splice(2,0,{action:legal.aggressive,risk:legal.min,label:'Raise to '+(state.players.find(p=>p.id===d.hero)!.street+legal.min)+' chips (minimum)'})}
 const preferred=choices.find(c=>c.action===d.preferred&&(d.preferred!=='raise'||c.risk===legal.max))
 if(!preferred)throw Error('Preferred lesson is not legal')
 return {scenario,state,history,choices,preferred,tier:preflopRaiseTier(state),holding:preflopHolding(d.cards).tier,pot:pot(state),position:position(scenario,d.hero),reason:preflopReason(state,d.cards,preferred,d.steal)}
}
