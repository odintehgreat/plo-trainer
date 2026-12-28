import {posteriorRanges} from './posteriorRanges'
import {responseEV} from './responseEV'
self.onmessage=(e:MessageEvent<{range:Parameters<typeof posteriorRanges>;response?:Parameters<typeof responseEV>}>)=>{
 try{self.postMessage({ranges:posteriorRanges(...e.data.range),responses:e.data.response?responseEV(...e.data.response):[]})}catch(e){self.postMessage({error:String(e)})}
}
