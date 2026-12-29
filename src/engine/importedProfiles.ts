import type {ImportedHand,ImportedMove} from './handHistory.ts'
import {botProfiles,type BotProfile,type BotStyle} from './bots.ts'
import type {Count} from './hudStats.ts'
export interface ImportedProfile {alias:string;tableSize:number;counts:Record<string,Count>;situations:Record<string,Record<string,Count>>;position:Record<string,Record<string,Count>>;archetype:BotStyle|null}
const add=(row:Record<string,Count>,key:string,hit:boolean)=>{const c=row[key]??={hits:0,opportunities:0};c.opportunities++;c.hits+=Number(hit)}
const aggression=(m:ImportedMove)=>m.action==='raise'||m.action==='bet'
const fraction=(c?:Count)=>c?.opportunities?c.hits/c.opportunities:null
/** Deliberately tentative full-ring/short-handed labels; HU needs its own
 * reference ranges. Small or selected samples remain unclassified. */
export function inferImportedArchetype(tableSize:number,counts:Record<string,Count>):BotStyle|null{
 if(tableSize<5||tableSize>6||(counts.VPIP?.opportunities??0)<80)return null
 const vpip=fraction(counts.VPIP)!,pfr=fraction(counts.PFR)!
 if(vpip>=.40&&pfr>=.24&&pfr/vpip>=.56)return 'Loose-aggressive'
 if(vpip>=.40&&pfr<=.16)return 'Loose-passive'
 if(vpip<=.26&&pfr>=.14&&pfr/vpip>=.65)return 'Tight-aggressive'
 if(vpip<=.26&&pfr<=.10)return 'Tight-passive'
 return null
}
export function importedProfiles(hands:ImportedHand[]){
 const map=new Map<string,ImportedProfile>()
 for(const h of hands)for(const p of h.players){
  const tableSize=h.players.length,key=p.alias+':'+tableSize
  if(!map.has(key))map.set(key,{alias:p.alias,tableSize,counts:{},situations:{},position:{},archetype:null})
  const r=map.get(key)!,pre=h.moves.filter(m=>m.street==='Preflop'),own=pre.filter(m=>m.seat===p.seat)
  const vpip=own.some(m=>aggression(m)||m.action==='call'&&m.amount>0),pfr=own.some(aggression)
  const pos=r.position[p.position]??={}
  for(const row of [r.counts,pos]){add(row,'VPIP',vpip);add(row,'PFR',pfr)}
  let raises=0,limped=false,rfi=false,three=false
  for(const m of pre){
   if(m.seat===p.seat&&m.canRaise){
    if(!raises&&!limped&&!rfi){add(r.counts,'RFI',aggression(m));add(pos,'RFI',aggression(m));rfi=true}
    if(raises===1&&!three){add(r.counts,'3-bet',aggression(m));add(pos,'3-bet',aggression(m));three=true}
   }
   if(aggression(m))raises++;if(!raises&&m.action==='call')limped=true
  }
  const initiative=pre.filter(aggression).at(-1)?.seat,flop=h.moves.filter(m=>m.street==='Flop')
  const firstBet=flop.findIndex(aggression),cb=flop.findIndex((m,i)=>m.seat===initiative&&m.canRaise&&(m.action==='check'||m.action==='bet')&&(firstBet<0||i<=firstBet))
  if(cb>=0){
   if(initiative===p.seat)add(r.counts,'Flop c-bet',flop[cb].action==='bet')
   if(flop[cb].action==='bet'){
    const tail=flop.slice(cb+1),raise=tail.findIndex(aggression)
    const response=tail.find((m,i)=>m.seat===p.seat&&p.seat!==initiative&&(raise<0||i<=raise)&&m.call>0)
    if(response)add(r.counts,'Flop fold to c-bet',response.action==='fold')
   }
  }
  // Count public decision opportunities rather than total hands; separate
  // price/crowd, street and position. No unseen cards inferred.
  for(const m of h.moves.filter(m=>m.seat===p.seat)){
   const price=m.call===0?'Free action':m.price<.15?'Cheap':m.price<.3?'Medium':'High'
   const key=[m.street,m.opponents===1?'Heads-up':'Multiway',price].join(' · ')
   const bucket=r.situations[key]??={}
   for(const a of ['fold','call','check','raise'] as const)add(bucket,a,a==='raise'?aggression(m):m.action===a)
  }
 }
 const out=[...map.values()]
 for(const r of out)r.archetype=inferImportedArchetype(r.tableSize,r.counts)
 return out.sort((a,b)=>(b.counts.VPIP?.opportunities??0)-(a.counts.VPIP?.opportunities??0)||a.alias.localeCompare(b.alias))
}
/** Explicit seed only; user subsequently fits the actual simulation and
 * checks held-out simulated frequencies. No automatic population claims. */
export function importedProfileSeed(r:ImportedProfile):BotProfile|null{
 if(!r.archetype)return null
 const rate=(key:string,min:number,fallback:number)=>{const c=r.counts[key];return c?.opportunities>=min?Math.round(100*c.hits/c.opportunities):fallback}
 const vpip=rate('VPIP',80,35),pfr=Math.min(vpip,rate('PFR',80,20))
 return {...botProfiles[r.archetype],targets:{vpip,pfr,threeBet:rate('3-bet',20,8),flopCbet:rate('Flop c-bet',20,55),foldFlopCbet:rate('Flop fold to c-bet',20,45)}}
}
