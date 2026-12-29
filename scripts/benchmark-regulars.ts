import {botProfiles,botStyles} from '../src/engine/bots.ts'
import {simulateProfileReport} from '../src/engine/calibration.ts'
import {addSeat,clearCards,presetScenario} from '../src/engine/scenario.ts'
const count=Number(process.argv[2]??300),seed=81279
if(!Number.isSafeInteger(count)||count<1||count>5000)throw Error('Use 1–5000 hands per profile')
for(const tableSize of [2,6]){
 let scenario=clearCards(presetScenario())
 while(scenario.seats.length<tableSize)scenario=addSeat(scenario)
 for(const style of botStyles){
  const r=simulateProfileReport(scenario,2,botProfiles[style], 'Balanced',count,seed,true)
  const metric=(key:string)=>{const c=r.hud[key];return c?.opportunities?Math.round(100*c.hits/c.opportunities)+'% ('+c.hits+'/'+c.opportunities+')':'—'}
  const air=Object.entries(r.river).filter(([key])=>key.startsWith('High card / board only')&&key.includes('High (≥30%)')).map(([,v])=>v)
  console.log(JSON.stringify({tableSize,style,hands:count,seed,bbPer100:Number(r.bbPer100.toFixed(1)),standardErrorBB100:Number(r.standardErrorBB100.toFixed(1)),vpip:metric('VPIP'),pfr:metric('PFR'),threeBet:metric('3-bet'),flopCbet:metric('Flop c-bet'),flopFold:metric('Flop fold to c-bet'),riverAirHighPrice:{calls:air.reduce((s,r)=>s+r.call,0),opportunities:air.reduce((s,r)=>s+r.opportunities,0)}}))
 }
}
