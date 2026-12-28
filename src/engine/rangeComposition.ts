import { handClasses,matchesClass,type WeightedHand } from './ranges.ts'
export interface CompositionRow {label:string;percent:number}
export interface RangeComposition {ranks:CompositionRow[];suits:CompositionRow[];pairs:CompositionRow[];classes:CompositionRow[]}
export function rangeComposition(hands:WeightedHand[]):RangeComposition{
 const ranks=[...'AKQJT98765432'].map(label=>({label,percent:0}))
 const suits=['Rainbow','Single-suited','Double-suited','Three of one suit','Four of one suit'].map(label=>({label,percent:0}))
 const pairs=['Unpaired','Single pair','Two pairs','Trips','Quads'].map(label=>({label,percent:0}))
 const classes=handClasses.filter(c=>c!=='Any hand').map(label=>({label,percent:0}))
 let total=0
 for(const {cards,weight} of hands){
   total+=weight
   const rankCounts=new Map<string,number>(),suitCounts=new Map<string,number>()
   for(const card of cards){rankCounts.set(card[0],(rankCounts.get(card[0])??0)+1);suitCounts.set(card[1],(suitCounts.get(card[1])??0)+1)}
   for(const row of ranks)if(rankCounts.has(row.label))row.percent+=weight
   const maxSuit=Math.max(...suitCounts.values())
   suits[maxSuit===4?4:maxSuit===3?3:maxSuit===1?0:suitCounts.size===2?2:1].percent+=weight
   const maxRank=Math.max(...rankCounts.values())
   pairs[maxRank===4?4:maxRank===3?3:maxRank===1?0:rankCounts.size===2?2:1].percent+=weight
   for(const row of classes)if(matchesClass(cards,row.label))row.percent+=weight
 }
 for(const row of [...ranks,...suits,...pairs,...classes])row.percent=total?100*row.percent/total:0
 return {ranks,suits,pairs,classes}
}
