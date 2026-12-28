import {botProfiles,type BotStyle,type BotMove,type BotProfile} from './bots.ts'
import type {RangeRule} from './ranges.ts'
export function inferredRange(style:BotStyle,moves:BotMove[],override?:BotProfile):RangeRule[]{
 const profile=override??botProfiles[style]
 let tilt=profile.fold*0.7
 for(const move of moves){
 const size=move.potBefore&&move.potBefore>0?Math.min(2,move.amount/move.potBefore):0
 if(move.action==='raise'||move.action==='bet')tilt+= (0.12+0.10*size)*(1-profile.aggression)
 else if(move.action==='call')tilt+=0.06
 else if(move.action==='check')tilt-=0.04
 }
 tilt=Math.max(0,Math.min(0.85,tilt))
 // Additive class weights, not posterior probabilities. Uniform floor preserves support.
 return [{handClass:'Any hand',weight:Math.round(100*(1-tilt))},{handClass:'AAxx',weight:Math.round(100*tilt)},{handClass:'Double-suited',weight:Math.round(70*tilt)},{handClass:'Rundown',weight:Math.round(60*tilt)},{handClass:'Broadway-heavy',weight:Math.round(50*tilt)}]
}
