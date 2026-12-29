import { actorLegal,runBots,type BotMove,type BotStyle,type BotOverrides } from './bots.ts'
import { actHand,type ManualHand } from './manualHand.ts'
import { pot,type Action } from './betting.ts'
import type { CardCode } from './cards.ts'

import type {ResponsePrediction} from './predictionCalibration.ts'

export interface Checkpoint {hand:ManualHand;history:BotMove[];chosen:BotMove;style:BotStyle;overrides:BotOverrides;prediction?:ResponsePrediction}
export interface PracticeBranch {hand:ManualHand;history:BotMove[]}

/** Preserve the original deal up to this point, including hidden hands.
 * Clone the checkpoint so even a later accidental mutation cannot alter it.
 * No future board or original subsequent actions enter the alternative.
 */
export function startBranch(checkpoint:Checkpoint):PracticeBranch{
 return structuredClone({hand:checkpoint.hand,history:checkpoint.history})
}
export function advanceBranch(branch:PracticeBranch,checkpoint:Checkpoint,action:Action,amount=0,random=Math.random):PracticeBranch{
 const hand=branch.hand,id=hand.scenario.heroId
 if(hand.result||hand.betting.actorId!==id)throw Error('Not a hero decision')
 const move:BotMove={id,action,amount:action==='call'?(actorLegal(hand.betting)?.call??0):amount,street:hand.betting.street,potBefore:pot(hand.betting),board:hand.scenario.board.filter((c):c is CardCode=>c!==null)}
 if(branch.history.length===checkpoint.history.length&&move.action===checkpoint.chosen.action&&move.amount===checkpoint.chosen.amount)throw Error('Choose a different action or size for the alternative.')
 const result=runBots(actHand(hand,id,action,amount,random),checkpoint.style,random,100,checkpoint.overrides)
 return {hand:result.hand,history:[...branch.history,move,...result.moves]}
}
export function continueBranch(branch:PracticeBranch,checkpoint:Checkpoint,random=Math.random):PracticeBranch{
 const result=runBots(branch.hand,checkpoint.style,random,100,checkpoint.overrides)
 return {hand:result.hand,history:[...branch.history,...result.moves]}
}
