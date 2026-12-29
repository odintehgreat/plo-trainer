import {botProfiles,botStyles,profileFor,type BotProfile,type BotStyle,type BotOverrides} from './bots.ts'
import {seatName,type Scenario} from './scenario.ts'
import type {BettingState} from './betting.ts'
import type {ArchivedHand} from './sessionArchive.ts'
import {hudStats,type Count,type HudRow} from './hudStats.ts'
import {observedSizing,type SizingSummary} from './sizingStats.ts'
import {RIVER_POLICY_VERSION} from './riverPolicy.ts'
import {sizingBiasFor} from './actionPolicy.ts'
import {streets} from './betting.ts'
import {PREFLOP_POLICY_VERSION,preflopPosition,type PreflopRaiseTier} from './preflopPolicy.ts'

export type Tendency='check'|'fold'|'call'|'raise'
export type OpponentProfile={id:number;name:string;label:string;profile:BotProfile;observed:Record<Tendency,Count>;preflopFacing?:Partial<Record<PreflopRaiseTier,Record<Tendency,Count>>>;hud?:HudRow;sizing?:SizingSummary;street:string;multiway:boolean}
export type OpponentContext=Record<number,OpponentProfile>
const keys=['preAgg','preFold','threeBet','flopAgg','flopFold'] as const
/** Targets are descriptive; compare only settings that actually affect the policy. */
function samePolicy(a:BotProfile,b:BotProfile){
 return a.archetype===b.archetype&&a.aggression===b.aggression&&a.fold===b.fold&&streets.every(street=>sizingBiasFor(a,street)===sizingBiasFor(b,street))&&!!a.weights===!!b.weights&&keys.every(k=>a.weights?.[k]===b.weights?.[k]&&a.headsUpWeights?.[k]===b.headsUpWeights?.[k])
}
const counter=():Count=>({hits:0,opportunities:0})
/** Only prior completed hands, same seat/policy/street and heads-up vs multiway.
 * Use first opportunity of each kind in each hand. No inferred or forced checks. */
export function opponentContext(state:BettingState,scenario:Scenario,style:BotStyle,overrides:BotOverrides,pastHands:ArchivedHand[]=[]):OpponentContext{
 const live=state.players.filter(p=>!p.folded)
 const multiway=live.length>2,street=state.street
 const hud=hudStats(pastHands),sizes=observedSizing(pastHands)
 const result:OpponentContext={}
 for(const p of live){
  if(p.id===scenario.heroId||p.remaining===0)continue
  const profile=profileFor(style,overrides,p.id)
  const observed={check:counter(),fold:counter(),call:counter(),raise:counter()}
  const preflopFacing:OpponentProfile['preflopFacing']={}
  for(const {hand,history} of pastHands){
   if(!hand.result)continue
   const moves=history.filter(m=>m.id===p.id&&m.street===street&&m.observation&&m.observation.action===m.action&&samePolicy(m.observation.profile,profile)&&m.observation.context.strategy?.street===street&&(street!=='River'||m.observation.context.riverPolicy===RIVER_POLICY_VERSION)&&(street!=='Preflop'||m.observation.context.preflopPolicy===PREFLOP_POLICY_VERSION)&&(m.observation.context.strategy.opponents>1)===multiway&&(!profile.headsUpWeights||!!profile.weights||(m.observation.context.strategy.tableSize===2)===(state.players.length===2)))
   const check=moves.find(m=>m.observation!.context.check&&m.observation!.context.canAggress&&(m.action==='check'||m.action==='bet'||m.action==='raise'))
   const facing=moves.find(m=>!m.observation!.context.check&&m.observation!.context.call>0&&['fold','call','raise'].includes(m.action))
   if(check){observed.check.opportunities++;if(check.action==='check')observed.check.hits++}
   if(facing)for(const key of ['fold','call','raise'] as const){observed[key].opportunities++;if(facing.action===key)observed[key].hits++}
   if(street==='Preflop')for(const tier of ['Raised','Reraised'] as const){
    const match=moves.find(m=>{const c=m.observation!.context;return c.preflopTier===tier&&c.call>0&&c.canAggress&&c.preflopPosition!==undefined&&Math.abs(c.preflopPosition-preflopPosition(state,p.id))<=.2&&['fold','call','raise'].includes(m.action)})
    if(match){const counts=preflopFacing[tier]??={check:counter(),fold:counter(),call:counter(),raise:counter()};for(const key of ['fold','call','raise'] as const){counts[key].opportunities++;if(match.action===key)counts[key].hits++}}
   }
  }
  result[p.id]={id:p.id,name:seatName(scenario,p.id),label:botStyles.find(s=>samePolicy(botProfiles[s],profile))??'Custom',profile,observed,...(street==='Preflop'?{preflopFacing}:{}),hud:hud[p.id],sizing:sizes[p.id]?.[street],street,multiway}
 }
 return result
}
/** Conservative approximate Wilson lower bound; hands are not necessarily independent.
 * A historical majority corroborates a prediction, never replaces it. */
export function observedOften(count:Count|undefined){
 if(!count||count.opportunities<20)return false
 const n=count.opportunities,p=count.hits/n,z2=1.96**2
 return (p+z2/(2*n)-1.96*Math.sqrt(p*(1-p)/n+z2/(4*n*n)))/(1+z2/n)>.5
}
