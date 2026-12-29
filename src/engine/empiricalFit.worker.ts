import {evaluateEmpirical} from './empiricalFit'
import type {ImportedHand} from './handHistory'
self.onmessage=(e:MessageEvent<{hands:ImportedHand[];fraction:number;samples:number}>)=>{
 try{const {hands,fraction,samples}=e.data;const report=evaluateEmpirical(hands,fraction,samples,progress=>self.postMessage({progress}));self.postMessage({report})}
 catch(e){self.postMessage({error:String(e)})}
}
