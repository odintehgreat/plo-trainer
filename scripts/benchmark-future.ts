import {performance} from 'node:perf_hooks'
import {presetScenario} from '../src/engine/scenario.ts'
import {beginHand,actHand} from '../src/engine/manualHand.ts'
import {actorLegal,runBots} from '../src/engine/bots.ts'
import {publicEquityScenario,publicActionInference} from '../src/engine/coaching.ts'
import {responseEV} from '../src/engine/responseEV.ts'
import {seededRandom} from '../src/engine/partialEquity.ts'
for(const count of [2,6,10]){
 const config=presetScenario()
 config.seats=Array.from({length:count},(_,i)=>({id:i+1,cards:[null,null,null,null],stack:200}))
 config.heroId=count===2?1:4;config.dealerId=1
 let fixture
 for(let seed=1;seed<=100&&!fixture;seed++){
 const random=seededRandom(seed)
 let hand=beginHand(config,random),history=[]
 for(let step=0;step<30&&!hand.result;step++){
 const bots=runBots(hand,'Loose-passive',random);hand=bots.hand;history.push(...bots.moves)
 if(hand.result||hand.betting.actorId!==config.heroId)break
 if(hand.betting.street==='Turn'&&hand.betting.players.filter(p=>!p.folded).length>=2){fixture={hand,history};break}
 const l=actorLegal(hand.betting)!
 hand=actHand(hand,config.heroId,l.check?'check':'call',0,random)
 }
 }
 if(!fixture)throw Error('No turn fixture for '+count)
 const {hand,history}=fixture,view=publicEquityScenario(hand,config.heroId),evidence=publicActionInference(hand,view,history)
 for(const future of [false,true])for(const batch of [1,4,undefined]){
 const reference=responseEV(view,hand.betting,evidence,'Loose-passive',{},512,777,undefined,future,Infinity,1)
 const runs=[]
 for(const seed of [42,43,44]){
 const start=performance.now(),rows=responseEV(view,hand.betting,evidence,'Loose-passive',{},10000,seed,undefined,future,1000,batch)
 runs.push({ms:performance.now()-start,ess:rows[0].effectiveSamples,proposals:rows[0].proposals,ev:rows.map(r=>r.ev),margin:rows.map(r=>r.margin),referenceGap:rows.map((r,i)=>r.ev-reference[i].ev)})
 }
 console.log(JSON.stringify({count,live:view.seats.length,observations:[...evidence.live,...evidence.folded].flat().length,future,batch:batch??'adaptive',budgetMs:1000,runs}))
 }
}
