import {sensitivity} from './sensitivity'
import {posteriorRanges} from './posteriorRanges'
import {responseEV} from './responseEV'
self.onmessage=(e:MessageEvent<{range:Parameters<typeof posteriorRanges>;response?:Parameters<typeof responseEV>;sensitivityId?:number}>)=>{
 try{if(e.data.sensitivityId!==undefined&&e.data.response){self.postMessage({sensitivity:sensitivity(e.data.response,e.data.sensitivityId)});return}self.postMessage({ranges:posteriorRanges(...e.data.range),responses:e.data.response?responseEV(...e.data.response):[]})}catch(e){self.postMessage({error:String(e)})}
}
