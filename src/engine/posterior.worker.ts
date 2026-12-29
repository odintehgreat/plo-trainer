import {sensitivity,type SensitivityAxis} from './sensitivity'
import {posteriorRanges} from './posteriorRanges'
import {responseEV} from './responseEV'
self.onmessage=(e:MessageEvent<{range:Parameters<typeof posteriorRanges>;response?:Parameters<typeof responseEV>;sensitivityId?:number;sensitivityAxis?:SensitivityAxis}>)=>{
 try{if(e.data.sensitivityId!==undefined&&e.data.response){self.postMessage({sensitivity:sensitivity(e.data.response,e.data.sensitivityId,e.data.sensitivityAxis)});return}self.postMessage({ranges:posteriorRanges(...e.data.range),responses:e.data.response?responseEV(...e.data.response):[]})}catch(e){self.postMessage({error:String(e)})}
}
