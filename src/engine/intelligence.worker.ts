import { analyzeBlockers } from './blockers'
import { analyzeVulnerability } from './vulnerability'
import { analyzeRunouts } from './runouts'
import { analyzeBoard } from './analyzeBoard'
import { findDraws } from './draws'
import { findImprovements } from './redraws'
import { assignedCards, type Scenario } from './scenario'
import type { CardCode } from './cards'
export function analyze(scenario: Scenario, selectedId: number) {
  const hole=scenario.seats.find(seat=>seat.id===selectedId)?.cards.filter((card):card is CardCode=>card!==null)??[]
  const board=scenario.board.filter((card):card is CardCode=>card!==null)
  const valid=!scenario.board.slice(0,board.length).some(card=>card===null)
  const blocked=assignedCards(scenario)
  return {blockers:valid?analyzeBlockers(hole,board,blocked.filter(c=>!hole.includes(c)&&!board.includes(c))):null,vulnerability:valid?analyzeVulnerability(scenario,selectedId):null,runouts:valid?analyzeRunouts(scenario,selectedId):[],board:analyzeBoard(scenario),draws:valid?findDraws(hole,board,blocked):[],improvements:valid?findImprovements(hole,board,blocked):[]}
}
self.onmessage=(event:MessageEvent<{scenario:Scenario;selectedId:number}>)=>{
  try {self.postMessage({result:analyze(event.data.scenario,event.data.selectedId)})}
  catch(error){self.postMessage({error:String(error)})}
}
