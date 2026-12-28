import { useEffect, useState } from 'react'
import type { Scenario } from '../engine/scenario'
import type { analyze } from '../engine/intelligence.worker'
type Result=ReturnType<typeof analyze>
export function useIntelligence(scenario:Scenario,selectedId:number){
  const key=JSON.stringify([scenario,selectedId])
  const [state,setState]=useState<{key:string;result?:Result;error?:string}|null>(null)
  useEffect(()=>{
    if(scenario.board.filter(Boolean).length<3)return
    let worker:Worker
    try{worker=new Worker(new URL('../engine/intelligence.worker.ts',import.meta.url),{type:'module'})}
    catch(error){setState({key,error:String(error)});return}
    let active=true
    worker.onmessage=(event:MessageEvent<{result?:Result;error?:string}>)=>{if(active)setState({key,...event.data});worker.terminate()}
    worker.onerror=event=>{if(active)setState({key,error:event.message||'Hand analysis failed'});worker.terminate()}
    worker.postMessage({scenario,selectedId})
    return()=>{active=false;worker.terminate()}
  },[key])
  return {result:state?.key===key?state.result:undefined,error:state?.key===key?state.error:undefined,pending:scenario.board.filter(Boolean).length>=3&&state?.key!==key}
}
