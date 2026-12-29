/** Reproducible premium-AA coach audit (showdown-only, no wall-clock budget). */
import {premiumAcesHand,premiumAces} from '../tests/fixtures/premiumAces.ts'
import {botStyles,actorLegal} from '../src/engine/bots.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {pokerAdvice} from '../src/engine/pokerAdvice.ts'
const hand=premiumAcesHand(),view=publicEquityScenario(hand,1),evidence=publicActionInference(hand,view,[])
const legal=actorLegal(hand.betting)!
const trials=Number(process.argv[2]??600)
if(!Number.isSafeInteger(trials)||trials<1)throw Error('Use a positive integer proposal count')
console.log('As Ah Js Th — heads-up button, 1/2 blinds, 200 stacks, uniform hidden range, seed 42, showdown-only')
console.table(botStyles.map(style=>{
 const rows=responseEV(view,hand.betting,evidence,style,{},trials,42,undefined,false)
 const call=rows.find(r=>r.action==='call')!,max=rows.find(r=>r.risk===legal.max)!
 const raw=[...rows].sort((a,b)=>b.ev-a.ev)[0],advice=pokerAdvice(hand.betting,premiumAces,[],rows)
 return {style,callEV:call.ev.toFixed(2),potEV:max.ev.toFixed(2),raw:raw.action+' '+raw.risk,coach:advice?.title,confidence:advice?.confidence,potFurtherRaise:(100*max.reraise).toFixed(1)+'%'}
}))
