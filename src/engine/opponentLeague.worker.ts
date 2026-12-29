import {botProfiles,botStyles,type BotStyle} from './bots'
import {frozenRegularsV1} from './frozenRegulars'
import {runLeagueMatch,pairedLeagueComparison,type LeagueConfig} from './opponentLeague'

export interface LeagueRequest {config:LeagueConfig;focal:BotStyle|'All styles';field:BotStyle|'All styles'|'Mixed';frozenField:boolean}
self.onmessage=(e:MessageEvent<LeagueRequest>)=>{
 try{
  const {config,focal,field,frozenField}=e.data,profiles=frozenField?frozenRegularsV1:botProfiles
  const focals=focal==='All styles'?botStyles:[focal],fields=field==='All styles'?botStyles:[field]
  const rows=[],goal=focals.length*fields.length
  for(const f of focals)for(const o of fields){
   const mixed:BotStyle[]=['Loose-aggressive','Tight-aggressive','Loose-passive','Balanced','Aggressive']
   const opponents=Array.from({length:config.tableSize-1},(_,i)=>profiles[o==='Mixed'?mixed[i%mixed.length]:o])
   const live=runLeagueMatch(config,botProfiles[f],opponents),base=runLeagueMatch(config,frozenRegularsV1[f],opponents)
   const paired=pairedLeagueComparison(live.returns,base.returns,config.tableSize)
   const {returns:liveReturns,...current}=live,{returns:baseReturns,...baseline}=base
   void liveReturns;void baseReturns
   rows.push({focal:f,field:o,current,baseline,paired})
   self.postMessage({progress:rows.length/goal})
  }
  self.postMessage({result:{request:e.data,rows,policySnapshot:'f5920fa regular v1'}})
 }catch(e){self.postMessage({error:String(e)})}
}
