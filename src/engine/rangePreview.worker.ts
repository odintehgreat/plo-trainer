import { rangeComposition } from './rangeComposition'
import { enumerateRange,summarizeRange,rangeCoverage,type RangeRule } from './ranges'
import { deck } from './scenario'
import type { CardCode } from './cards'
self.onmessage=(event:MessageEvent<{rules:RangeRule[];blocked:CardCode[];fixed:CardCode[]}>)=>{
 try{const {rules,blocked,fixed}=event.data;const hands=enumerateRange(rules,blocked,fixed);const summary=summarizeRange(hands);self.postMessage({result:{...summary,...rangeCoverage(summary.combinations,summary.totalWeight,deck.filter(c=>!blocked.includes(c)&&!fixed.includes(c)).length,fixed.length),composition:rangeComposition(hands),examples:hands.slice(0,8)}})}
 catch(error){self.postMessage({error:String(error)})}
}
