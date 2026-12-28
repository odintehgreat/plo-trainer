import { handClasses,type RangeRule } from './ranges.ts'
export const rangePositions=['Early','Middle','Late','Small blind','Big blind'] as const
export const rangeActions=['Open','Call','Raise'] as const
export type RangePosition=typeof rangePositions[number]
export type RangeAction=typeof rangeActions[number]
export function templatePosition(position:string):RangePosition{
 if(position==='SB'||position==='BTN/SB')return 'Small blind'
 if(position==='BB')return 'Big blind'
 if(['BTN','CO'].includes(position))return 'Late'
 if(['MP','LJ','HJ'].includes(position))return 'Middle'
 return 'Early'
}
// Illustrative relative combination weights, not empirical frequencies or solver charts.
const base:Record<RangePosition,number[]>={
 Early:[100,35,35,25,0],
 Middle:[100,55,50,40,5],
 Late:[100,75,70,60,15],
 'Small blind':[100,50,45,35,5],
 'Big blind':[100,50,50,40,10],
}
const factors:Record<RangeAction,number[]>={Open:[1,1,1,1,1],Call:[0.45,1,1,0.8,1.2],Raise:[1,0.45,0.35,0.45,0.1]}
export function rangeTemplate(position:RangePosition,action:RangeAction):RangeRule[]{
 return handClasses.map((handClass,i)=>({handClass,weight:Math.min(100,Math.round(base[position][i]*factors[action][i]))}))
}
