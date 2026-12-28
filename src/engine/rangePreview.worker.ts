import { enumerateRange,summarizeRange,type RangeRule } from './ranges'
import type { CardCode } from './cards'
self.onmessage=(event:MessageEvent<{rules:RangeRule[];blocked:CardCode[];fixed:CardCode[]}>)=>{
 try{const {rules,blocked,fixed}=event.data;const hands=enumerateRange(rules,blocked,fixed);self.postMessage({result:{...summarizeRange(hands),examples:hands.slice(0,8)}})}
 catch(error){self.postMessage({error:String(error)})}
}
