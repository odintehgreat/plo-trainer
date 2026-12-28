import {callSettlementEV} from './callSettlementEV'
self.onmessage=(e:MessageEvent<Parameters<typeof callSettlementEV>>)=>{
 try{self.postMessage({result:callSettlementEV(...e.data)})}catch(error){self.postMessage({error:String(error)})}
}
