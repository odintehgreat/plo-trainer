import {addSeat,presetScenario,type Scenario} from '../../src/engine/scenario.ts'
import {startBetting,playAction} from '../../src/engine/betting.ts'
import type {ManualHand} from '../../src/engine/manualHand.ts'
import type {SavedSession} from '../../src/engine/sessionArchive.ts'
import {deck} from '../../src/engine/scenario.ts'
import type {CardCode} from '../../src/engine/cards.ts'

export const premiumAces:CardCode[]=['As','Ah','Js','Th']
export function premiumAcesHand(kind:'button'|'bb'|'threeBet'|'multiway'|'capped'='button'):ManualHand{
 let scenario:Scenario={...presetScenario(),board:[null,null,null,null,null]}
 if(kind==='multiway')while(scenario.seats.length<6)scenario=addSeat(scenario)
 if(kind==='bb'||kind==='capped')scenario={...scenario,heroId:2}
 if(kind==='capped')scenario.seats[0].stack=4
 const available=deck.filter(c=>!premiumAces.includes(c))
 let offset=0
 scenario.seats=scenario.seats.map(s=>({...s,cards:s.id===scenario.heroId?[...premiumAces]:available.slice(offset,offset+=4)}))
 let betting=startBetting(scenario)
 if(kind==='bb'||kind==='capped')betting=playAction(betting,1,'raise',kind==='capped'?3:5)
 if(kind==='threeBet'){
  betting=playAction(betting,1,'raise',5)
  betting=playAction(betting,2,'raise',16)
 }
 if(kind==='multiway')while(betting.actorId!==scenario.heroId)betting=playAction(betting,betting.actorId!,'call',2)
 return {scenario,betting}
}
export function premiumAcesSession(kind:Parameters<typeof premiumAcesHand>[0]='button'):SavedSession{
 return {version:1,hand:premiumAcesHand(kind),history:[],checkpoints:[],archive:[],cursor:6,seed:6,number:1,added:0,style:'Loose-aggressive',overrides:{},manual:false,continuous:true,rebuy:200}
}
