export function aggressionEV(pot:number,risk:number,matched:number,equity:number,foldProbability:number){
 const called=equity*(pot+risk+matched)-risk
 return foldProbability*pot+(1-foldProbability)*called
}
export function bluffThreshold(pot:number,risk:number){return risk/(pot+risk)}

export interface ResponseAssumption {fold:number;matched:number}
export function multiwayEV(pot:number,risk:number,opponents:ResponseAssumption[],equityByCallers:number[]){
 if(opponents.length<1||opponents.length>9||equityByCallers.length<=opponents.length)throw Error('Invalid response model')
 let ev=0,allFold=0
 const counts=Array<number>(opponents.length+1).fill(0)
 for(let mask=0;mask<2**opponents.length;mask++){
 let probability=1,matched=0,callers=0
 opponents.forEach((o,i)=>{if(mask&(1<<i)){probability*=1-o.fold;matched+=o.matched;callers++}else probability*=o.fold})
 counts[callers]+=probability
 if(!callers){allFold+=probability;ev+=probability*pot}
 else ev+=probability*(equityByCallers[callers]*(pot+risk+matched)-risk)
 }
 return {ev,allFold,counts}
}
