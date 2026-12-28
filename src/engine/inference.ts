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

/** Relative narrative support, not probabilities or combination-level posterior weights. */
export function lineEvidence(moves:BotMove[],profile:BotProfile){
 let value=1,draw=1,bluff=1
 const timeline=moves.map(move=>{
 const board=move.board??[]
 const paired=new Set(board.map(c=>c[0])).size<board.length
 const suited=board.some(c=>board.filter(d=>d[1]===c[1]).length>=2)
 const ranks=board.map(c=>'23456789TJQKA'.indexOf(c[0])+2)
 const connected=ranks.some((r,i)=>ranks.some((s,j)=>i!==j&&Math.abs(r-s)>0&&Math.abs(r-s)<=3))
 const size=move.potBefore?move.amount/move.potBefore:0
 if(move.action==='bet'||move.action==='raise'){
 value*=1.4+Math.min(1,size)*0.5
 draw*=board.length===5?0.65:suited||connected?1.4:0.95
 bluff*=0.8+profile.aggression*0.8
 }else if(move.action==='call'){
 value*=1.05;draw*=board.length<5&&(suited||connected)?1.5:0.8;bluff*=0.6
 }else if(move.action==='check'){value*=0.85;bluff*=1.15}
 if(paired&&(move.action==='bet'||move.action==='raise'))value*=1.15
 const sum=value+draw+bluff
 value=3*value/sum;draw=3*draw/sum;bluff=3*bluff/sum
 return {street:move.street,action:move.action,texture:board.length===0?'Preflop':[paired?'paired':'unpaired',suited?'suit interaction':'rainbow',connected?'connected':'disconnected'].join(', '),value,draw,bluff}
 })
 return timeline
}
