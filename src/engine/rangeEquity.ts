import { deck,type EquityInput } from './scenario.ts'
import { enumerateRange,createRangeSampler } from './ranges.ts'
import type { CardCode } from './cards.ts'
/** Independent weighted proposals conditioned on all hands being disjoint.
 * Uniform seats and board are completed after custom ranges; their completion
 * count is constant for every accepted proposal. Never silently fall back.
 */
export function createWeightedCompletionSampler(input:EquityInput,random:()=>number){
 const fixed=[...input.players.flat(),...input.board,...(input.deadCards??[])]
 const samplers=input.players.map((hand,i)=>{
   const rules=input.ranges?.[i]
   if(rules==null)return null
   const blocked=fixed.filter(c=>!hand.includes(c))
   const hands=enumerateRange(rules,blocked,hand)
   if(!hands.length)throw Error('Player '+(i+1)+' has no legal combinations in their range.')
   return createRangeSampler(hands,random)
 })
 return ():EquityInput=>{
   for(let attempt=0;attempt<10000;attempt++){
     const used=new Set(fixed)
     const players:CardCode[][]=input.players.map(h=>[...h])
     let collision=false
     for(let i=0;i<players.length;i++){
       const sample=samplers[i]
       if(!sample)continue
       const hand=sample()
       for(const card of hand){
         if(input.players[i].includes(card))continue
         if(used.has(card)){collision=true;break}
         used.add(card)
       }
       if(collision)break
       players[i]=hand
     }
     if(collision)continue
     const pool=deck.filter(c=>!used.has(c))
     const draw=()=>{
       const index=Math.floor(random()*pool.length)
       return pool.splice(index,1)[0]
     }
     for(const hand of players)while(hand.length<4)hand.push(draw())
     const board=[...input.board]
     while(board.length<5)board.push(draw())
     return {players,board}
   }
   throw Error('Unable to sample compatible ranges after 10,000 proposals. Broaden conflicting ranges.')
 }
}
