import {botProfiles,botStyles} from '../src/engine/bots.ts'
import {frozenRegularsV1} from '../src/engine/frozenRegulars.ts'
import {compareProfileRate} from '../src/engine/profileAudit.ts'
import {runLeagueMatch} from '../src/engine/opponentLeague.ts'
const hands=Number(process.argv[2]??1200)
if(!Number.isInteger(hands)||hands<6||hands>100000)throw Error('Specify 6–100000 replay hands per style/table/seed')
const seeds=[600259,998917]
const mixed=['Balanced','Tight-passive','Loose-passive','Tight-aggressive','Loose-aggressive'] as const
const reports:Record<string,ReturnType<typeof runLeagueMatch>>={}
for(const seed of seeds)for(const tableSize of [2,6])for(const style of botStyles){
 const config={hands:Math.ceil(hands/tableSize)*tableSize,seed,tableSize,stackBB:100}
 const result=runLeagueMatch(config,botProfiles[style],tableSize===2?[frozenRegularsV1.Balanced]:mixed.map(s=>frozenRegularsV1[s]))
 reports[[seed,tableSize,style].join('|')]=result
 const {returns,...report}=result
 void returns
 if(!process.argv.includes('--summary'))console.log(JSON.stringify({style,field:tableSize===2?'Frozen balanced':'Frozen mixed',...report}))
}

if(process.argv.includes('--summary')){
 const comparisons=[
  ['Loose-aggressive','Tight-aggressive','VPIP'],['Loose-passive','Tight-passive','VPIP'],
  ['Loose-aggressive','Loose-passive','PFR'],['Loose-aggressive','Loose-passive','3-bet'],
  ['Tight-aggressive','Tight-passive','PFR'],['Tight-aggressive','Tight-passive','3-bet'],
  ['Tight-passive','Loose-passive','Flop fold to c-bet'],
  ['Aggressive','Balanced','PFR'],['Balanced','Passive','PFR'],
  ...['Flop','Turn','River'].flatMap(s=>[
   ['Loose-aggressive','Loose-passive',s+' Aggressive action'],
   ['Tight-aggressive','Tight-passive',s+' Aggressive action'],
   ['Loose-aggressive','Loose-passive',s+' c-bet'],
   ['Aggressive','Passive',s+' Aggressive action'],
   ['Balanced','Passive',s+' Aggressive action'],
   ['Loose-passive','Tight-passive',s+' Call facing wager']
  ])
 ]
 for(const tableSize of [2,6])for(const [a,b,metric] of comparisons){
  const samples=seeds.map(seed=>({seed,...compareProfileRate(reports[[seed,tableSize,a].join('|')].hud,reports[[seed,tableSize,b].join('|')].hud,metric)}))
  const status=samples.some(s=>s.status==='review')?'review':samples.every(s=>s.status==='aligned')?'aligned':'insufficient'
  console.log(JSON.stringify({tableSize,a,b,metric,status,samples}))
 }
}
