import {startBetting,playAction,advanceRound,pot,type Action,type Street} from './betting.ts'
import {actorLegal,type BotMove} from './bots.ts'
import type {Scenario} from './scenario.ts'
import type {CardCode} from './cards.ts'

/** One explicitly source-linked, incomplete public hand. Factual action and
 * card data from the indexed original post; never a fabricated completed sample. */
export const riverRaiseCase={
 title:'PLO100: two pair facing a river pot-raise',
 source:'https://forumserver.twoplustwo.com/38/omaha/plo100-villain-raises-river-wtf-938488/',
 note:'Two Plus Two, Dec 2010. Opponent described as a regular, but no statistics or previous history were supplied. The source excerpt ends at the decision; no result is assumed.',
 board:['As','Th','6c','3c','9h'] as CardCode[],
 hero:['2h','Tc','Kh','Ac'] as CardCode[],
 line:[
  ['Preflop',1,'raise',350],['Preflop',2,'call',300],['Preflop',3,'fold',0],
  ['Flop',2,'check',0],['Flop',1,'bet',600],['Flop',2,'call',600],
  ['Turn',2,'check',0],['Turn',1,'check',0],
  ['River',2,'bet',1500],['River',1,'raise',6500],
 ] as [Street,number,Action,number][]
}
export function buildRiverRaiseCase(){
 const c=riverRaiseCase
 let scenario:Scenario={heroId:2,dealerId:1,blinds:{small:50,big:100},seats:[{id:1,cards:Array(4).fill(null),stack:10500},{id:2,cards:[...c.hero],stack:10000},{id:3,cards:Array(4).fill(null),stack:10000}],board:Array(5).fill(null)}
 let betting=startBetting(scenario)
 const history:BotMove[]=[]
 for(const [street,id,action,amount] of c.line){
  if(betting.street!==street){betting=advanceRound(betting);const n=street==='Flop'?3:street==='Turn'?4:5;scenario={...scenario,board:Array.from({length:5},(_,i)=>i<n?c.board[i]:null)}}
  if(betting.street!==street||betting.actorId!==id)throw Error('Invalid forum case line')
  if(action==='call'&&actorLegal(betting)?.call!==amount)throw Error('Invalid forum call')
  history.push({id,action,amount,street,potBefore:pot(betting),board:scenario.board.filter(c=>c!==null)})
  betting=playAction(betting,id,action,amount)
 }
 if(betting.actorId!==scenario.heroId)throw Error('Invalid forum decision')
 return {hand:{scenario,betting},history}
}
