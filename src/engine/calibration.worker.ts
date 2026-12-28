import {fitProfile} from './calibration'
self.onmessage=(e:MessageEvent<Parameters<typeof fitProfile> extends infer P ? P : never>)=>{
 try{const [config,id,profile,style,count,seed]=e.data
 const result=fitProfile(config,id,profile,style,count,seed,fraction=>self.postMessage({fraction}))
 self.postMessage({result})
 }catch(e){self.postMessage({error:String(e)})}
}
