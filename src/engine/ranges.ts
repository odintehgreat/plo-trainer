import { deck } from './scenario.ts'
import type { CardCode } from './cards.ts'
export const handClasses = ['AAxx','Double-suited','Rundown','Broadway-heavy','Any hand'] as const
export type HandClass = typeof handClasses[number]
export interface RangeRule { handClass: HandClass; weight: number }
export interface WeightedHand { cards: CardCode[]; weight: number }
export function matchesClass(cards:CardCode[],handClass:HandClass):boolean {
 if(cards.length!==4)return false
 const ranks=cards.map(c=>'23456789TJQKA'.indexOf(c[0])+2)
 switch(handClass){
 case 'AAxx':return ranks.filter(r=>r===14).length>=2
 case 'Double-suited':return new Set(cards.map(c=>c[1])).size===2 && cards.filter(c=>c[1]===cards[0][1]).length===2
 case 'Rundown':return new Set(ranks).size===4&&(Math.max(...ranks)-Math.min(...ranks)===3||[14,2,3,4].every(r=>ranks.includes(r)))
 case 'Broadway-heavy':return ranks.filter(r=>r>=10).length>=3
 case 'Any hand':return true
 }
}
/** Additive relative weights for overlapping rules; zero weight excludes a combination. */
export function rangeWeight(cards:CardCode[],rules:RangeRule[]):number {
 return rules.reduce((sum,rule)=>sum+(matchesClass(cards,rule.handClass)?rule.weight:0),0)
}
export function enumerateRange(rules:RangeRule[],blocked:CardCode[]=[],fixed:CardCode[]=[]):WeightedHand[]{
 if(rules.some(r=>!handClasses.includes(r.handClass)||!Number.isFinite(r.weight)||r.weight<0||r.weight>100))throw Error('Invalid range weight or class')
 if(fixed.length>4||new Set(fixed).size!==fixed.length||fixed.some(c=>blocked.includes(c)||!deck.includes(c)))return []
 const pool=deck.filter(c=>!blocked.includes(c)&&!fixed.includes(c))
 const result:WeightedHand[]=[]
 function visit(start:number,chosen:CardCode[]){
   if(chosen.length+fixed.length===4){
     const cards=[...fixed,...chosen],weight=rangeWeight(cards,rules)
     if(weight>0)result.push({cards,weight})
     return
   }
   for(let i=start;i<=pool.length-(4-fixed.length-chosen.length);i++)visit(i+1,[...chosen,pool[i]])
 }
 visit(0,[])
 return result
}
export function summarizeRange(hands:WeightedHand[]){
 return {combinations:hands.length,totalWeight:hands.reduce((sum,h)=>sum+h.weight,0)}
}
export function createRangeSampler(hands:WeightedHand[],random:()=>number){
 const cumulative:number[]=[]
 let total=0
 for(const hand of hands){if(!Number.isFinite(hand.weight)||hand.weight<=0)throw Error('Invalid combination weight');total+=hand.weight;cumulative.push(total)}
 if(!total||!Number.isFinite(total))throw Error('Empty or invalid range')
 return ()=>{
   const target=random()*total
   let low=0,high=cumulative.length-1
   while(low<high){const mid=(low+high)>>>1;if(target<cumulative[mid])high=mid;else low=mid+1}
   return [...hands[low].cards]
 }
}

export function validRangeRules(value:unknown):value is RangeRule[]{
 return Array.isArray(value)&&value.length<=handClasses.length&&value.every(r=>r&&handClasses.includes(r.handClass)&&typeof r.weight==='number'&&Number.isFinite(r.weight)&&r.weight>=0&&r.weight<=100)&&new Set(value.map(r=>r.handClass)).size===value.length
}
export function rangeCoverage(combinations:number,totalWeight:number,availableCount:number,fixedCount:number){
 const n=availableCount,k=4-fixedCount
 let possible=1
 if(k<0||n<k)possible=0
 else for(let i=1;i<=k;i++)possible=possible*(n-i+1)/i
 return {possible,coverage:possible?100*combinations/possible:0,averageWeight:combinations?totalWeight/combinations:0}
}
