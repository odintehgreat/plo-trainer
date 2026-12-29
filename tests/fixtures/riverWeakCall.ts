import {nutValueBetSession} from './nutValueBet.ts'
import {botProfiles} from '../../src/engine/bots.ts'
/** Dry board, hero has top set; villain has only high card. Cursor 6 yields
 * a roll that previously called a pot-sized bet under the loose-passive policy. */
export function riverWeakCallSession(){
 const session=nutValueBetSession()
 session.hand.scenario.board=['Ks','9h','7d','4c','2s']
 session.hand.scenario.seats[0].cards=['Kh','Kd','8c','6s']
 session.hand.scenario.seats[1].cards=['Ah','Qc','Jd','3h']
 return {...session,style:'Loose-passive' as const,overrides:{2:botProfiles['Loose-passive']},seed:6,cursor:6}
}
