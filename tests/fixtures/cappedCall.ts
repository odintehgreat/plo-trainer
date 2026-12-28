import {presetScenario,addSeat} from '../../src/engine/scenario.ts'
import {startBetting,type BettingState} from '../../src/engine/betting.ts'
import type {SavedSession} from '../../src/engine/sessionArchive.ts'
export function cappedRiver(){
 const scenario=addSeat(presetScenario())
 scenario.board=['As','Ks','Qs','2d','3c']
 scenario.seats[0].cards=['Js','Ts','4h','5h']
 scenario.seats[1].cards=['Ah','Kh','Qh','Jh']
 scenario.seats[2].cards=['Ad','Kd','Qd','Jd']
 const betting:BettingState={...startBetting(scenario),street:'River',actorId:1,currentBet:20,lastRaise:20,players:[
  {id:1,starting:15,remaining:5,total:10,street:0},
  {id:2,starting:100,remaining:70,total:30,street:20,actedAt:20},
  {id:3,starting:100,remaining:70,total:30,street:20,actedAt:20}
 ]}
 return {scenario,betting}
}
export function cappedCallSession():SavedSession{
 return {version:1,hand:cappedRiver(),history:[],checkpoints:[],archive:[],cursor:17,seed:17,number:1,added:0,style:'Balanced',overrides:{},manual:false,continuous:true,rebuy:200}
}
