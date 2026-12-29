import type {CardCode} from './cards.ts'
import {potSizingPresets} from './potSizing.ts'
import {pairedActionMoments} from './pairedActionEV.ts'
import {responseBatch,adaptiveResponseBatch} from './samplingPolicy.ts'
import {createPosteriorProposal} from './posteriorProposal.ts'
import {postflopHolding,type PostflopHolding} from './postflopHolding.ts'
import {postflopContinuation} from './postflopContinuation.ts'
import {continuationMove,continuationEquity} from './continuationPolicy.ts'
import {playAction,advanceRound,returnUncalled,type BettingState} from './betting.ts'
import {publicTablePressure} from './regPolicy.ts'
import {actorLegal,botMove,botActionContext,profileFor,type BotStyle,type BotOverrides} from './bots.ts'
import {actionThresholds,sampleSizing,createStrengthEvaluator,type ActionInference,type ActionObservation} from './actionPolicy.ts'
import {seededRandom} from './partialEquity.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {settleHand} from './settlement.ts'
import {bestMadeHand} from './madeHand.ts'
import {riverHolding,type RiverHolding} from './riverPolicy.ts'
import {preflopHolding,preflopContinuation,type PreflopHolding} from './preflopPolicy.ts'
import {addHandEvidence,classifyHolding,emptyHandEvidence,finishHandEvidence,rescaleHandEvidence,type SampleHolding} from './responseHandEvidence.ts'

/** Every current round closes with a fixed legal continuation,
 * followed by optional fixed-policy future streets.
 * Inputs must be public: hero cards only, plus action-time observations. */
export type ResponseTrial = {index:number;log:number;payoffs:number[]}
export function responseEV(view:Scenario,state:BettingState,evidence:ActionInference,style:BotStyle,overrides:BotOverrides,trials=600,seed=42,selected?:number,future=true,budgetMs=Infinity,proposalBatch?:number,observe?:(trial:ResponseTrial)=>void,trackOpponent?:number){
 const hero=view.heroId,legal=actorLegal(state)
 const prepared=prepareEquity(view)
 if(!prepared.input||state.actorId!==hero||!legal)return []
 if(view.seats.some(s=>s.id!==hero&&s.cards.some(c=>c!==null)))throw Error('Response model requires hidden opponents')
 const sizes=legal.min===null||legal.max===null?[]:[...new Set([...potSizingPresets(state).map(p=>p.amount),...(selected!==undefined&&Number.isSafeInteger(selected)&&selected>=legal.min&&selected<=legal.max?[selected]:[])])].sort((a,b)=>a-b)
 const initialBatch=proposalBatch??responseBatch(view.seats.length,[...evidence.live,...evidence.folded].reduce((n,l)=>n+l.length,0))
 const sample=createPosteriorProposal({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},evidence,seed,initialBatch)
 const strength=createStrengthEvaluator(),random=seededRandom(seed^0x9e3779b9)
 const candidates=[{action:legal.check?'check' as const:'call' as const,risk:legal.call},...sizes.map(risk=>({action:legal.aggressive,risk}))]
 const rows=candidates.map(({action,risk})=>({action,risk,ev:0,ev2:0,futureDelta:0,branchEV:{uncontested:0,contested:0,aggression:0},allFold:0,reraise:0,futureAggression:{count:0,amount:0,flexibleCount:0,position:0},responses:view.seats.filter(s=>s.id!==hero).map(s=>({id:s.id,fold:0,call:0,check:0,raise:0,isolated:0,reached:0,reachedSquares:0,holding:emptyHandEvidence()}))}))
 const pairs=pairedActionMoments([...candidates,...(!legal.check?[{action:'fold',risk:0}]:[])])
 const board=prepared.input.board,heroRank=board.length>=3?bestMadeHand(prepared.input.players[view.seats.findIndex(s=>s.id===hero)],board):null
 const preflop=state.street==='Preflop'
 const started=performance.now()
 let proposals=0,total=0,squares=0,maxLog=-Infinity
 for(let i=0;i<trials;i++){
  if(i>=1&&performance.now()-started>=budgetMs)break
  if(Number.isFinite(budgetMs)&&i>=256&&i%64===0&&squares>0&&total*total/squares>=400&&rows.every(row=>2*Math.sqrt(Math.max(0,row.ev2/total-(row.ev/total)**2)/(total*total/squares))<=state.bigBlind))break
  const batch=proposalBatch??adaptiveResponseBatch(initialBatch,proposals,squares?total*total/squares:0,future)
  proposals++
  const {deal,log}=sample(batch)
  if(!Number.isFinite(log))continue
  if(log>maxLog){
   const scale=Math.exp(maxLog-log);total*=scale;squares*=scale*scale;pairs.rescale(scale)
   for(const row of rows){row.ev*=scale;row.ev2*=scale;row.futureDelta*=scale;row.branchEV.uncontested*=scale;row.branchEV.contested*=scale;row.branchEV.aggression*=scale;row.allFold*=scale;row.reraise*=scale;row.futureAggression.count*=scale;row.futureAggression.amount*=scale;row.futureAggression.flexibleCount*=scale;row.futureAggression.position*=scale;for(const r of row.responses){r.fold*=scale;r.call*=scale;r.check*=scale;r.raise*=scale;r.isolated*=scale;r.reached*=scale;r.reachedSquares*=scale*scale;rescaleHandEvidence(r.holding,scale)}}
   maxLog=log
  }
  const w=Math.exp(log-maxLog);total+=w;squares+=w*w
  const completed={...view,board:deal.board,seats:view.seats.map((s,j)=>({...s,cards:deal.players[j]}))}
  const strengths=new Map(view.seats.map((s,j)=>[s.id,strength(deal.players[j],prepared.input!.board,true)]))
  const premiums=new Map(preflop?view.seats.map((s,j)=>[s.id,preflopHolding(deal.players[j])] as const):[])
  const draws=new Map(view.seats.map(s=>[s.id,random()]))
  const payoffs:number[]=[]
  const holdings=new Map<number,SampleHolding|null>(),postflopHoldings=new Map<number,PostflopHolding>(),riverHoldings=new Map<number,RiverHolding|null>()
  for(const row of rows){
   const linesBySeat=new Map<number,ActionObservation[]>(view.seats.map((s,j)=>[s.id,[...(evidence.live[j]??[])]]))
   let next=playAction(state,hero,row.action,row.risk)
   let raised=false
   const callers=new Set<number>()
   const extraRandom=seededRandom(seed^Math.imul(i+1,0x85ebca6b))
   while(next.actorId!==null){
    const id=next.actorId,l=actorLegal(next)
    if(!l)throw Error('Unexpected response actor')
    if(id===hero){next=playAction(next,id,l.check?'check':'fold');continue}
    if(heroRank&&!holdings.has(id)){
     const hole=deal.players[view.seats.findIndex(s=>s.id===id)],made=bestMadeHand(hole,board)
     holdings.set(id,classifyHolding(hole,board,heroRank,made))
     if(board.length===5)riverHoldings.set(id,riverHolding(hole,board,made))
     if(profileFor(style,overrides,id).archetype)postflopHoldings.set(id,postflopHolding(hole,board,made)!)
    }
    const river=riverHoldings.get(id)
    const profile=profileFor(style,overrides,id),post=postflopHoldings.get(id)
    const context=botActionContext(next,profile,l,river,premiums.get(id),post,profile.archetype?publicTablePressure(next,id,p=>profileFor(style,overrides,p)):undefined)
    const {aggression,foldCut}=actionThresholds(context,profile,strengths.get(id)!,river,premiums.get(id),post)
    const r=row.responses.find(r=>r.id===id)!,u=draws.get(id)!
    r.reached+=w;r.reachedSquares+=w*w
    const holding=holdings.get(id)??null
    if(u<aggression){
     r.raise+=w;addHandEvidence(r.holding,holding,'raise',w);raised=true
     if(l.min!==null&&l.max!==null){
      const size=sampleSizing(l.min,l.max,strengths.get(id)!,profileFor(style,overrides,id),extraRandom,next.street)
      linesBySeat.get(id)?.push({action:l.aggressive,board,context:{...context,sizing:{min:l.min,max:l.max,amount:size}},profile:profileFor(style,overrides,id)})
      next=playAction(next,id,l.aggressive,size)
     }
     break
    }
    const fold=!l.check&&u>foldCut
    if(fold)r.fold+=w;else if(l.check)r.check+=w;else {r.call+=w;callers.add(id)}
    const action=fold?'fold':l.check?'check':'call'
    addHandEvidence(r.holding,holding,action,w)
    linesBySeat.get(id)?.push({action,board:prepared.input!.board,context,profile:profileFor(style,overrides,id)})
    next=playAction(next,id,action)
   }
   if(raised){
    row.reraise+=w
    if(preflop)next=continuePreflop(next,hero,style,overrides,strengths,premiums,extraRandom,linesBySeat)
    else next=continuePostflop(next,hero,style,overrides,view,deal.players,board,strengths,postflopHoldings,riverHoldings,extraRandom,linesBySeat)
   }
   if(preflop&&!raised&&row.action==='raise'&&state.players.filter(p=>!p.folded).length>2){
    const others=next.players.filter(p=>!p.folded&&p.id!==hero)
    if(others.length===1&&callers.has(others[0].id))row.responses.find(r=>r.id===others[0].id)!.isolated+=w
   }
   const heroFolded=!!next.players.find(p=>p.id===hero)?.folded
   const uncontested=!heroFolded&&next.players.filter(p=>!p.folded).length===1
   if(uncontested)row.allFold+=w
   const baseline=settleHand({...returnUncalled(next),street:'River',actorId:null},completed)
   row.branchEV[heroFolded?'aggression':uncontested?'uncontested':'contested']+=w*(baseline.players.find(p=>p.id===hero)!.stack-state.players.find(p=>p.id===hero)!.remaining)
   const beforeFuture=next
   if(future&&!heroFolded&&next.street!=='River'&&next.players.filter(p=>!p.folded&&p.remaining>0).length>=2)next=rolloutFuture(next,completed,style,overrides,strength,seededRandom(seed+i*7919),linesBySeat,trackOpponent===undefined?undefined:(id,amount,min,max)=>{
    if(id!==trackOpponent)return
    row.futureAggression.count+=w;row.futureAggression.amount+=w*amount
    if(max>min){row.futureAggression.flexibleCount+=w;row.futureAggression.position+=w*(amount-min)/(max-min)}
   })
   const result=future&&next!==beforeFuture?settleHand({...returnUncalled(next),street:'River',actorId:null},completed):baseline
   row.futureDelta+=w*(result.players.find(p=>p.id===hero)!.stack-baseline.players.find(p=>p.id===hero)!.stack)
   const delta=result.players.find(p=>p.id===hero)!.stack-state.players.find(p=>p.id===hero)!.remaining
   row.ev+=w*delta;row.ev2+=w*delta*delta;payoffs.push(delta)
  }
  pairs.add(legal.check?payoffs:[...payoffs,0],w)
  observe?.({index:i,log,payoffs})
 }
 if(!total)throw Error('No supported response samples')
 const paired=pairs.finish()
 return rows.map((row,i)=>({...row,paired:paired[i],ev:row.ev/total,futureDelta:row.futureDelta/total,branchEV:{uncontested:row.branchEV.uncontested/total,contested:row.branchEV.contested/total,aggression:row.branchEV.aggression/total},margin:2*Math.sqrt(Math.max(0,row.ev2/total-(row.ev/total)**2)/(total*total/squares)),allFold:row.allFold/total,reraise:row.reraise/total,proposals,elapsedMs:Number.isFinite(budgetMs)?performance.now()-started:0,effectiveSamples:total*total/squares,futureAggression:{perPath:row.futureAggression.count/total,meanAmount:row.futureAggression.count?row.futureAggression.amount/row.futureAggression.count:null,meanPosition:row.futureAggression.flexibleCount?row.futureAggression.position/row.futureAggression.flexibleCount:null},responses:row.responses.map(r=>({id:r.id,fold:r.reached?r.fold/r.reached:0,call:r.reached?r.call/r.reached:0,check:r.reached?r.check/r.reached:0,raise:r.reached?r.raise/r.reached:0,...(preflop?{isolated:r.isolated/total}:{}),reached:r.reached/total,effectiveSamples:r.reachedSquares?r.reached*r.reached/r.reachedSquares:0,...(heroRank?{handEvidence:finishHandEvidence(r.holding,total)}:{})}))}))
}

/** Close the actual preflop round after an opponent raises. First-response
 * bars intentionally stop before this continuation; settlement includes it. */
function continuePreflop(state:BettingState,hero:number,style:BotStyle,overrides:BotOverrides,strengths:Map<number,number>,premiums:Map<number,PreflopHolding>,random:()=>number,linesBySeat:Map<number,ActionObservation[]>){
 let next=state,steps=0
 while(next.actorId!==null){
  if(++steps>1000)throw Error('Preflop continuation action limit')
  const id=next.actorId,legal=actorLegal(next)
  if(!legal)throw Error('Missing preflop continuation action')
  if(id===hero){
   const move=preflopContinuation(next,legal,premiums.get(hero)!)
   next=playAction(next,id,move.action,move.amount)
  }else{
   const move=botMove(next,style,random,strengths.get(id)!,profileFor(style,overrides,id),undefined,premiums.get(id),undefined,publicTablePressure(next,id,p=>profileFor(style,overrides,p)))
   linesBySeat.get(id)?.push({...move.observation!,board:[]})
   next=playAction(next,id,move.action,move.amount)
  }
 }
 return next
}

function continuePostflop(state:BettingState,hero:number,style:BotStyle,overrides:BotOverrides,view:Scenario,holes:CardCode[][],board:CardCode[],strengths:Map<number,number>,holdings:Map<number,PostflopHolding>,rivers:Map<number,RiverHolding|null>,random:()=>number,lines:Map<number,ActionObservation[]>){
 let next=state,steps=0
 while(next.actorId!==null){
  if(++steps>1000)throw Error('Postflop continuation action limit')
  const id=next.actorId,hole=holes[view.seats.findIndex(s=>s.id===id)]
  if(id===hero){
   if(!holdings.has(id))holdings.set(id,postflopHolding(hole,board)!)
   const move=postflopContinuation(next,holdings.get(id)!)
   next=playAction(next,id,move.action,move.amount)
  }else{
   if(board.length===5&&!rivers.has(id))rivers.set(id,riverHolding(hole,board))
   const profile=profileFor(style,overrides,id)
   if(profile.archetype&&!holdings.has(id))holdings.set(id,postflopHolding(hole,board)!)
   const move=botMove(next,style,random,strengths.get(id)!,profile,rivers.get(id),undefined,holdings.get(id),profile.archetype?publicTablePressure(next,id,p=>profileFor(style,overrides,p)):undefined)
   lines.get(id)?.push({...move.observation!,board})
   next=playAction(next,id,move.action,move.amount)
  }
 }
 return next
}

/** Heuristic hero continuation and configured opponent policies, not optimized strategies. Each actor sees only its own cards and the street prefix. */
export function rolloutFuture(state:BettingState,deal:Scenario,style:BotStyle,overrides:BotOverrides,strength=createStrengthEvaluator(),random=Math.random,linesBySeat=new Map<number,ActionObservation[]>(),onAggression?:(id:number,amount:number,min:number,max:number)=>void){
 let next=state
 for(let rounds=0;rounds<3&&next.street!=='River'&&next.players.filter(p=>!p.folded).length>1;rounds++){
 next=advanceRound(next)
 const board=deal.board.slice(0,next.street==='Flop'?3:next.street==='Turn'?4:5).filter(c=>c!==null)
 let steps=0
 while(next.actorId!==null){
 if(++steps>1000)throw Error('Continuation action limit')
 const id=next.actorId,legal=actorLegal(next)
 if(!legal)throw Error('Missing continuation action')
 const hole=deal.seats.find(s=>s.id===id)!.cards.filter(c=>c!==null)
 const value=strength(hole,board,true)
 const opponents=next.players.filter(p=>!p.folded&&p.id!==id)
 const move=id===deal.heroId?continuationMove(next,hole,board,value,continuationEquity(hole,board,opponents.length,random()*4294967296,opponents.map(p=>profileFor(style,overrides,p.id).fold),strength,12,opponents.map(p=>linesBySeat.get(p.id)??[]))):botMove(next,style,random,value,profileFor(style,overrides,id),next.street==='River'?riverHolding(hole,board):null,undefined,profileFor(style,overrides,id).archetype?postflopHolding(hole,board):undefined,publicTablePressure(next,id,p=>profileFor(style,overrides,p)))
 if(id!==deal.heroId){
 if(move.action===legal.aggressive&&legal.min!==null&&legal.max!==null)onAggression?.(id,move.amount,legal.min,legal.max)
 const observation=(move as ReturnType<typeof botMove>).observation!
 const line=linesBySeat.get(id)??[];line.push({...observation,board});linesBySeat.set(id,line)
 }
 next=playAction(next,id,move.action,move.amount)
 }
 }
 return next
}

/** Never substitute a different aggressive size if the selected amount is invalid. */
export function selectedResponse(rows:ReturnType<typeof responseEV>,amount?:number){
 const aggressive=rows.filter(r=>r.action==='bet'||r.action==='raise')
 return aggressive.length?aggressive.find(r=>r.risk===amount):rows[0]
}
