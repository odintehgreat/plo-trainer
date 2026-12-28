import {useState} from 'react'
import {fitProfile} from '../engine/calibration'
import type {Scenario} from '../engine/scenario'
import type {BotProfile,BotStyle} from '../engine/bots'
export function CalibrationPanel({scenario,id,profile,style,onApply}:{scenario:Scenario;id:number;profile:BotProfile;style:BotStyle;onApply:(p:BotProfile)=>void}){
 const [result,setResult]=useState<ReturnType<typeof fitProfile>|null>(null)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 return <div><button type="button" disabled={busy} onClick={()=>{setBusy(true);setError('');setResult(null);window.setTimeout(()=>{try{setResult(fitProfile(scenario,id,profile,style,100))}catch(e){setError(String(e))}finally{setBusy(false)}},30)}}>{busy?'Calibrating…':'Fit VPIP / PFR (2,500 training hands)'}</button>{error&&<p role="alert">{error}</p>}{result&&<><p>Training RMS error: {result.trainingError.toFixed(1)} percentage points. Independent 200-hand holdout:</p>{Object.entries(result.holdout).filter(([k])=>['VPIP','PFR','3-bet','Flop c-bet','Flop fold to c-bet'].includes(k)).map(([k,c])=><p key={k}>{k}: {(100*c.hits/c.opportunities).toFixed(1)}% ({c.hits}/{c.opportunities})</p>)}<button type="button" onClick={()=>onApply(result.profile)}>Apply fitted policy weights</button></>}</div>
}
