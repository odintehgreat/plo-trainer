import {applyAction,nextActor,returnUncalled,pot,type BettingState} from './betting.ts'
import {actorLegal,profileFor,type BotStyle,type BotOverrides} from './bots.ts'
import {actionLikelihood,actionThresholds,strategicContext,createStrengthEvaluator,type ActionInference} from './actionPolicy.ts'
import {createCompletionSampler,seededRandom} from './partialEquity.ts'
import {prepareEquity,type Scenario} from './scenario.ts'
import {settleHand} from './settlement.ts'

/** One response round, fold to any reraise, otherwise immediate showdown.
 * Inputs must be public: hero cards only, plus action-time observations. */
export function responseEV(view:Scenario,state:BettingState,evidence:ActionInference,style:BotStyle,overrides:BotOverrides,trials=600,seed=42,selected?:number){
 const hero=view.heroId,legal=actorLegal(state)
 const prepared=prepareEquity(view)
 if(!prepared.input||state.actorId!==hero||!legal)return []
 if(view.seats.some(s=>s.id!==hero&&s.cards.some(c=>c!==null)))throw Error('Response model requires hidden opponents')
 const sizes=legal.min===null||legal.max===null?[]:[...new Set([legal.min,Math.round((legal.min+legal.max)/2),legal.max,...(selected!==undefined&&Number.isSafeInteger(selected)&&selected>=legal.min&&selected<=legal.max?[selected]:[])])].sort((a,b)=>a-b)
 const sample=createCompletionSampler({...prepared.input,players:[...prepared.input.players,...evidence.folded.map(()=>[])]},seed)
 const strength=createStrengthEvaluator(),random=seededRandom(seed^0x9e3779b9)
 const candidates=[{action:legal.check?'check' as const:'call' as const,risk:legal.call},...sizes.map(risk=>({action:legal.aggressive,risk}))]
 const rows=candidates.map(({action,risk})=>({action,risk,ev:0,ev2:0,allFold:0,reraise:0,responses:view.seats.filter(s=>s.id!==hero).map(s=>({id:s.id,fold:0,call:0,raise:0,reached:0}))}))
 let total=0,squares=0,maxLog=-Infinity
 for(let i=0;i<trials;i++){
  const deal=sample(),lines=[...evidence.live,...evidence.folded]
  let log=0
  lines.forEach((line,j)=>{for(const o of line)log+=Math.log(actionLikelihood(o,strength(deal.players[j],o.board,!!o.context.strategy)))})
  if(!Number.isFinite(log))continue
  if(log>maxLog){
   const scale=Math.exp(maxLog-log);total*=scale;squares*=scale*scale
   for(const row of rows){row.ev*=scale;row.ev2*=scale;row.allFold*=scale;row.reraise*=scale;for(const r of row.responses){r.fold*=scale;r.call*=scale;r.raise*=scale;r.reached*=scale}}
   maxLog=log
  }
  const w=Math.exp(log-maxLog);total+=w;squares+=w*w
  const completed={...view,board:deal.board,seats:view.seats.map((s,j)=>({...s,cards:deal.players[j]}))}
  const strengths=new Map(view.seats.map((s,j)=>[s.id,strength(deal.players[j],prepared.input!.board,true)]))
  const draws=new Map(view.seats.map(s=>[s.id,random()]))
  for(const row of rows){
   let next=applyAction(state,hero,row.action,row.risk)
   next={...next,actorId:nextActor(next,hero)}
   let raised=false
   while(next.actorId!==null){
    const id=next.actorId,l=actorLegal(next)
    if(id===hero||!l)throw Error('Unexpected response actor')
    const context={check:l.check,call:l.call,canAggress:l.min!==null&&l.max!==null,aggressive:l.aggressive,pot:pot(next),strategy:strategicContext(next,id)}
    const {aggression,foldCut}=actionThresholds(context,profileFor(style,overrides,id),strengths.get(id)!)
    const r=row.responses.find(r=>r.id===id)!,u=draws.get(id)!
    r.reached+=w
    if(u<aggression){r.raise+=w;raised=true;break}
    const fold=!l.check&&u>foldCut
    if(fold)r.fold+=w;else r.call+=w
    next=applyAction(next,id,fold?'fold':l.check?'check':'call')
    next={...next,actorId:nextActor(next,id)}
   }
   if(raised){row.reraise+=w;row.ev-=w*row.risk;row.ev2+=w*row.risk*row.risk;continue}
   if(next.players.filter(p=>!p.folded).length===1)row.allFold+=w
   const result=settleHand({...returnUncalled(next),street:'River',actorId:null},completed)
   const delta=result.players.find(p=>p.id===hero)!.stack-state.players.find(p=>p.id===hero)!.remaining
   row.ev+=w*delta;row.ev2+=w*delta*delta
  }
 }
 if(!total)throw Error('No supported response samples')
 return rows.map(row=>({...row,ev:row.ev/total,margin:2*Math.sqrt(Math.max(0,row.ev2/total-(row.ev/total)**2)/(total*total/squares)),allFold:row.allFold/total,reraise:row.reraise/total,effectiveSamples:total*total/squares,responses:row.responses.map(r=>({...r,fold:r.reached?r.fold/r.reached:0,call:r.reached?r.call/r.reached:0,raise:r.reached?r.raise/r.reached:0,reached:r.reached/total}))}))
}
