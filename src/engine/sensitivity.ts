import {responseEV} from './responseEV.ts'
import {profileFor} from './bots.ts'
export function sensitivity(args:Parameters<typeof responseEV>,id:number){
 const [view,state,evidence,style,overrides]=args
 const base=profileFor(style,overrides,id)
 return [-.2,0,.2].map(delta=>{
 const fold=Math.max(0,Math.min(1,base.fold+delta))
 const weights=base.weights?{...base.weights,preFold:Math.max(0,Math.min(1,base.weights.preFold+delta)),flopFold:Math.max(0,Math.min(1,base.weights.flopFold+delta))}:undefined
 const rows=responseEV(view,state,evidence,style,{...overrides,[id]:{...base,fold,weights}},256,42,args[7],false)
 const options:{action:string;risk:number;ev:number;margin:number}[]=rows.map(r=>({action:r.action,risk:r.risk,ev:r.ev,margin:r.margin}))
 if(rows.some(r=>r.action==='call'))options.push({action:'fold',risk:0,ev:0,margin:0})
 options.sort((a,b)=>b.ev-a.ev)
 return {delta,fold,best:options[0],alternative:options[1],ess:rows[0]?.effectiveSamples??0}
 })
}
