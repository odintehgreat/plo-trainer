import {cappedRiver,cappedCallSession} from './cappedCall.ts'
import type {SavedSession} from '../../src/engine/sessionArchive.ts'

/** Heads-up river nuts, opponent checked to hero and is configured passive. */
export function nutValueBetSession():SavedSession{
 const {scenario,betting}=cappedRiver()
 const two={...scenario,seats:scenario.seats.slice(0,2)}
 const hand={scenario:two,betting:{...betting,currentBet:0,lastRaise:2,players:betting.players.slice(0,2).map(p=>({...p,starting:100,remaining:85,street:0,total:15,actedAt:p.id===2?0:undefined}))}}
 return {...cappedCallSession(),hand,overrides:{2:{aggression:0,fold:0}}}
}
