import {beginHand,actHand} from '../../src/engine/manualHand.ts'
import {presetScenario,addSeat} from '../../src/engine/scenario.ts'
import {seededRandom} from '../../src/engine/partialEquity.ts'
import {pot,legalActions,type Action} from '../../src/engine/betting.ts'
import type {BotMove} from '../../src/engine/bots.ts'
import type {SavedSession} from '../../src/engine/sessionArchive.ts'

/** Legal seeded five-seat preflop sequence, ending just before hero's final
 * all-in call. Three different winners, a folded hand, and an uncalled refund. */
export function multiwayShowdown(){
 let scenario=presetScenario()
 for(let i=0;i<3;i++)scenario=addSeat(scenario)
 scenario.heroId=5
 scenario.seats.forEach((p,i)=>p.stack=[5,11,20,100,16][i])
 const seed=17,random=seededRandom(seed)
 let hand=beginHand(scenario,random)
 const history:BotMove[]=[]
 const steps:[number,Action,number][]=[[4,'fold',0],[5,'raise',7],[1,'call',5],[2,'raise',10],[3,'raise',18]]
 for(const [id,action,amount] of steps){
  history.push({id,action,amount,street:hand.betting.street,potBefore:pot(hand.betting),board:[]})
  hand=actHand(hand,id,action,amount,random)
 }
 const session:SavedSession={version:1,hand,history,checkpoints:[],archive:[],cursor:random.snapshot(),seed,number:1,added:0,style:'Balanced',overrides:{},manual:false,continuous:true,rebuy:200}
 const call=legalActions(hand.betting,5)!.call
 const completed=actHand(hand,5,'call',call,random)
 return {session,completed,call}
}
