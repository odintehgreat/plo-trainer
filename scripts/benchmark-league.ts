import {botProfiles,botStyles,type BotProfile,type BotStyle} from '../src/engine/bots.ts'
import {frozenRegularsV1} from '../src/engine/frozenRegulars.ts'
import {runLeagueMatch,pairedLeagueComparison,type LeagueConfig} from '../src/engine/opponentLeague.ts'

const mode=process.argv[2]??'matrix',hands=Number(process.argv[3]??120)
if(!['matrix','tune','tight','compare','candidate'].includes(mode)||!Number.isInteger(hands)||hands<1||hands>10000)throw Error('Usage: node scripts/benchmark-league.ts matrix|tune|tight|compare|candidate 1–10000')
const trainingSeed=81279,holdoutSeed=3791879511
const rake=process.argv.includes('--rake')?{fraction:.05,capBB:3}:undefined
const passiveStyles=['Passive','Tight-passive','Loose-passive'] as const
const strip=<T extends {returns:number[]}>(r:T)=>{const {returns,...rest}=r;void returns;return rest}
const field=(styles:readonly BotStyle[],size:number,profiles:Readonly<Record<BotStyle,BotProfile>>)=>Array.from({length:size-1},(_,i)=>profiles[styles[i%styles.length]])
const mixed:BotStyle[]=['Loose-aggressive','Tight-aggressive','Loose-passive','Balanced','Aggressive']
const proposed=(style:typeof passiveStyles[number],factor:number):BotProfile=>{
 const p=frozenRegularsV1[style],pre=style==='Tight-passive'?.20:style==='Loose-passive'?.23:.22
 return {...p,aggression:p.aggression*factor,weights:{preAgg:pre*factor,preFold:p.fold,threeBet:.12*factor,flopAgg:.13*factor,flopFold:p.fold}}
}
if(mode==='tight'){
 const p=frozenRegularsV1['Tight-passive']
 const variants=[{label:'value-open',preAgg:.18,preFold:.55,threeBet:.14,flopAgg:.11},{label:'defend-45',preAgg:.15,preFold:.45,threeBet:.09,flopAgg:.10},{label:'defend-38',preAgg:.15,preFold:.38,threeBet:.09,flopAgg:.10},{label:'value-defend-45',preAgg:.20,preFold:.45,threeBet:.14,flopAgg:.15},{label:'value-defend-40',preAgg:.22,preFold:.40,threeBet:.16,flopAgg:.13}]
 for(const seed of [trainingSeed,198421])for(const other of ['Balanced','Loose-aggressive','Tight-aggressive'] as const){
  const c:LeagueConfig={hands:Math.ceil(hands/2)*2,seed,tableSize:2,stackBB:100,rake}
  const opponents=[frozenRegularsV1[other]],base=runLeagueMatch(c,p,opponents)
  for(const {label,...weights} of variants){
   const profile={...p,weights:{...weights,flopFold:p.fold}}
   const r=runLeagueMatch(c,profile,opponents)
   console.log(JSON.stringify({mode,style:'Tight-passive',label,pool:other,seed,base:strip(base),candidate:strip(r),paired:pairedLeagueComparison(r.returns,base.returns,2)}))
  }
 }
}else if(mode==='tune'||mode==='compare'||mode==='candidate'){
 // Research only: tune on a small deliberately varied training panel; compare
 // chosen live defaults on new seeds/held-out opponents and contexts.
 const sizes=mode==='tune'?[2]:[2,6],depths=mode==='tune'?[100]:[25,100]
 const pools:BotStyle[][]=mode==='tune'?[['Balanced'],['Loose-aggressive'],['Tight-aggressive']]:[['Balanced'],['Aggressive'],['Tight-passive'],['Loose-aggressive'],mixed]
 for(const style of passiveStyles)for(const tableSize of sizes)for(const stackBB of depths)for(const pool of pools){
  if(tableSize===2&&pool.length>1)continue
  const c:LeagueConfig={hands:Math.ceil(hands/tableSize)*tableSize,seed:mode==='tune'?trainingSeed:holdoutSeed,tableSize,stackBB,rake}
  const opponents=field(pool,tableSize,frozenRegularsV1),base=runLeagueMatch(c,frozenRegularsV1[style],opponents)
  const candidates=mode==='tune'?[.75,1,1.3].map(f=>({label:String(f),profile:proposed(style,f)})):[{label:mode==='candidate'?'proposed':'live',profile:mode==='candidate'?(style==='Tight-passive'?{...frozenRegularsV1[style],weights:{preAgg:.22,preFold:.40,threeBet:.16,flopAgg:.13,flopFold:.55}}:proposed(style,.75)):botProfiles[style]}]
  for(const {label,profile} of candidates){
   const r=runLeagueMatch(c,profile,opponents)
   console.log(JSON.stringify({mode,style,label,pool:pool.join('/'),tableSize,stackBB,seed:c.seed,hands:c.hands,base:strip(base),candidate:strip(r),paired:pairedLeagueComparison(r.returns,base.returns,tableSize)}))
  }
 }
}else {
 for(const tableSize of [2,6])for(const stackBB of [25,100])for(const seed of [trainingSeed,holdoutSeed])for(const focal of botStyles){
  for(const opponent of botStyles){
   const c={tableSize,stackBB,seed,hands:Math.ceil(hands/tableSize)*tableSize,rake}
   const r=runLeagueMatch(c,botProfiles[focal],field([opponent],tableSize,botProfiles))
   console.log(JSON.stringify({mode,focal,opponent,opponentVersion:'current',...strip(r)}))
  }
  // A heterogeneous field and previous frozen Balanced reference.
  const c={tableSize,stackBB,seed,hands:Math.ceil(hands/tableSize)*tableSize,rake}
  console.log(JSON.stringify({mode,focal,opponent:'Balanced',opponentVersion:'frozen-v1',...strip(runLeagueMatch(c,botProfiles[focal],field(['Balanced'],tableSize,frozenRegularsV1)))}))
  if(tableSize>2)console.log(JSON.stringify({mode,focal,opponent:'mixed',opponentVersion:'frozen-v1',...strip(runLeagueMatch(c,botProfiles[focal],field(mixed,tableSize,frozenRegularsV1)))}))
 }
}
