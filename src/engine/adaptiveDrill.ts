import {beginHand,actHand} from './manualHand.ts'
import {actorLegal,runBots,type BotMove} from './bots.ts'
import {seededRandom} from './partialEquity.ts'
import {pot} from './betting.ts'
import type {Checkpoint} from './counterfactual.ts'
/** Generate a fresh legal decision on the target street, using original table and profiles. */
export function adaptiveDrill(source:Checkpoint,seed:number){
 const random=seededRandom(seed),target=source.hand.betting.street
 const config={...source.hand.scenario,seats:source.hand.scenario.seats.map(s=>({...s,stack:source.hand.betting.players.find(p=>p.id===s.id)!.starting}))}
 for(let attempt=0;attempt<80;attempt++){
 let hand=beginHand(config,random),history:BotMove[]=[]
 for(let step=0;step<40&&!hand.result;step++){
 const bots=runBots(hand,source.style,random,100,source.overrides);hand=bots.hand;history.push(...bots.moves)
 if(hand.result||hand.betting.actorId!==config.heroId)break
 const legal=actorLegal(hand.betting)!
 if(hand.betting.street===target)return {hand,history,style:source.style,overrides:source.overrides}
 const action=legal.check?'check':'call'
 history.push({id:config.heroId,action,amount:legal.call,street:hand.betting.street,potBefore:pot(hand.betting),board:hand.scenario.board.filter(c=>c!==null)})
 hand=actHand(hand,config.heroId,action,0,random)
 }
 }
 return null
}
