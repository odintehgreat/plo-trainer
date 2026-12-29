import type {BotMove} from './bots.ts'
import type {Checkpoint} from './counterfactual.ts'
import type {ArchivedHand} from './sessionArchive.ts'
import type {responseEV} from './responseEV.ts'

export const responseActions=['fold','call','check','raise'] as const
export type ResponseAction=typeof responseActions[number]
export type ResponseRow=ReturnType<typeof responseEV>[number]
export interface PredictionSettings {infer:boolean;future:boolean}
export interface ResponsePrediction {
 action:string;risk:number;effectiveSamples:number;proposals:number;settings:PredictionSettings
 seats:{id:number;reached:number;effectiveSamples:number;fold:number;call:number;check:number;raise:number}[]
}
const probability=(n:number)=>Number.isFinite(n)&&n>=0&&n<=1+1e-9
/** Only copy the exact, already computed public row for the actual action. */
export function capturePrediction(rows:ResponseRow[],move:BotMove,settings?:PredictionSettings):ResponsePrediction|undefined{
 const row=rows.find(r=>r.action===move.action&&r.risk===move.amount)
 if(!row||!settings||!Number.isFinite(row.effectiveSamples)||row.effectiveSamples<=0||!Number.isFinite(row.proposals)||row.proposals<=0)return
 return {action:row.action,risk:row.risk,effectiveSamples:row.effectiveSamples,proposals:row.proposals,settings:{...settings},seats:row.responses.map(({id,reached,effectiveSamples,fold,call,check,raise})=>({id,reached,effectiveSamples,fold,call,check,raise}))}
}
const sameMove=(a:BotMove|undefined,b:BotMove)=>a?.id===b.id&&a.action===b.action&&a.street===b.street&&a.amount===b.amount&&a.potBefore===b.potBefore&&JSON.stringify(a.board)===JSON.stringify(b.board)
export interface PredictionObservation {
 id:number;reached:number;actual:ResponseAction|null;effectiveSamples:number;probabilities:Record<ResponseAction,number>;actionScored:boolean
}
/** Match the simulated first-response window: same street until first
 * opponent aggression (inclusive), another hero turn, or street/hand end. */
export function observePrediction(checkpoint:Checkpoint,history:BotMove[]):PredictionObservation[]|null{
 const {prediction:p,chosen,hand}=checkpoint
 if(!p||p.action!==chosen.action||p.risk!==chosen.amount||chosen.id!==hand.scenario.heroId||!sameMove(history[checkpoint.history.length],chosen)||!checkpoint.history.every((m,i)=>sameMove(history[i],m)))return null
 if(!Array.isArray(p.seats))return null
 const observed=new Map<number,ResponseAction>()
 for(const m of history.slice(checkpoint.history.length+1)){
  if(m.street!==chosen.street||m.id===chosen.id)break
  const action=m.action==='bet'?'raise':m.action
  if(!observed.has(m.id))observed.set(m.id,action)
  if(action==='raise')break
 }
 return p.seats.filter(s=>probability(s.reached)&&s.id!==chosen.id&&hand.betting.players.some(q=>q.id===s.id&&!q.folded&&q.remaining>0)).map(s=>{
  const probabilities={fold:s.fold,call:s.call,check:s.check,raise:s.raise}
  const actual=observed.get(s.id)??null
  return {id:s.id,reached:Math.min(1,s.reached),actual,effectiveSamples:s.effectiveSamples,probabilities,actionScored:actual!==null&&s.reached>0&&responseActions.every(a=>probability(s[a]))&&Math.abs(responseActions.reduce((sum,a)=>sum+s[a],0)-1)<1e-6}
 })
}
export interface ReliabilityBin {low:number;high:number;count:number;predicted:number;observed:number}
const bins=()=>Array.from({length:5},(_,i)=>({low:i/5,high:(i+1)/5,count:0,predicted:0,observed:0}))
const addBin=(rows:ReliabilityBin[],p:number,actual:boolean)=>{const b=rows[Math.min(4,Math.floor(Math.max(0,p)*5))];b.count++;b.predicted+=p;b.observed+=Number(actual)}
export function predictionCalibration(hands:ArchivedHand[]){
 const groups=new Map<string,{street:BotMove['street'];tableSize:number;decisions:number;missing:number;lowSupport:number;opportunities:number;reached:number;actionCount:number;reachError:number;actionError:number;actions:Record<ResponseAction,{predicted:number;actual:number;bins:ReliabilityBin[]}>;reachBins:ReliabilityBin[]}>()
 for(const entry of hands){
  if(!entry.hand.result)continue
  for(const c of entry.checkpoints){
   const tableSize=c.hand.scenario.seats.length,key=c.chosen.street+':'+tableSize
   if(!groups.has(key))groups.set(key,{street:c.chosen.street,tableSize,decisions:0,missing:0,lowSupport:0,opportunities:0,reached:0,actionCount:0,reachError:0,actionError:0,actions:{fold:{predicted:0,actual:0,bins:bins()},call:{predicted:0,actual:0,bins:bins()},check:{predicted:0,actual:0,bins:bins()},raise:{predicted:0,actual:0,bins:bins()}},reachBins:bins()})
   const g=groups.get(key)!;g.decisions++
   const observations=observePrediction(c,entry.history)
   if(!observations?.length){g.missing++;continue}
   if(c.prediction!.effectiveSamples<200)g.lowSupport++
   for(const o of observations){
    g.opportunities++;g.reached+=Number(o.actual!==null);g.reachError+=(o.reached-Number(o.actual!==null))**2
    addBin(g.reachBins,o.reached,o.actual!==null)
    if(!o.actionScored)continue
    g.actionCount++
    for(const a of responseActions){const p=o.probabilities[a],hit=o.actual===a;g.actions[a].predicted+=p;g.actions[a].actual+=Number(hit);g.actionError+=(p-Number(hit))**2;addBin(g.actions[a].bins,p,hit)}
   }
  }
 }
 return [...groups.values()].map(g=>({...g,reachBrier:g.opportunities?g.reachError/g.opportunities:null,actionBrier:g.actionCount?g.actionError/g.actionCount:null}))
}
