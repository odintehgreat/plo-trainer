export function aggressionEV(pot:number,risk:number,matched:number,equity:number,foldProbability:number){
 const called=equity*(pot+risk+matched)-risk
 return foldProbability*pot+(1-foldProbability)*called
}
export function bluffThreshold(pot:number,risk:number){return risk/(pot+risk)}
