import type { Scenario } from './scenario.ts'
export const DEFAULT_BLINDS={small:1,big:2}
export const DEFAULT_STACK=200
export function validChips(value:unknown):value is number{return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=1_000_000_000}
export function validBlinds(value:unknown):boolean{
 if(!value||typeof value!=='object')return false
 const b=value as {small:unknown;big:unknown}
 return validChips(b.small)&&validChips(b.big)&&b.big>0&&b.small<=b.big
}
export function stackFor(scenario:Scenario,id:number){return scenario.seats.find(s=>s.id===id)?.stack??DEFAULT_STACK}
export function effectiveStacks(scenario:Scenario,id:number){
 return scenario.seats.filter(s=>s.id!==id).map(s=>({id:s.id,chips:Math.min(stackFor(scenario,id),stackFor(scenario,s.id))}))
}
