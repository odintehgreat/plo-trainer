/** Seeded synthetic train/holdout comparison with optional street sizing targets.
 * Pass a count per candidate and optional seat count (otherwise 2 and 6). */
import {fitProfile,simulateProfileReport} from '../src/engine/calibration.ts'
import {presetScenario,addSeat} from '../src/engine/scenario.ts'
import {botProfiles} from '../src/engine/bots.ts'
import {streets} from '../src/engine/betting.ts'
const count=Number(process.argv[2]??250)
const tables=process.argv[3]?[Number(process.argv[3])]:[2,6]
for(const size of tables){
 if(!Number.isInteger(size)||size<2||size>10)throw Error('Choose 2–10 seats')
 let scenario=presetScenario();while(scenario.seats.length<size)scenario=addSeat(scenario)
 const profile={...botProfiles.Balanced,targets:{vpip:35,pfr:20,threeBet:8,flopCbet:55,foldFlopCbet:45},sizingTargets:{Preflop:60,Flop:50,Turn:55,River:60}}
 const result=fitProfile(scenario,2,profile,'Balanced',count,42)
 // Baseline uses the same independent holdout seed and deals, but not fitted settings.
 const baseline=simulateProfileReport(scenario,2,profile,'Balanced',count*2,result.holdoutReport.seed)
 console.log(JSON.stringify({size,baseline,result}))
 console.error('Seats',size,'training RMS',result.trainingError.toFixed(1),'holdout hands',result.holdoutReport.hands)
 console.error(streets.map(s=>s+': '+(result.holdoutReport.sizing[s].mean===null?'—':(100*result.holdoutReport.sizing[s].mean!).toFixed(1)+'%')+' ('+result.holdoutReport.sizing[s].flexible+')').join('; '))
}
