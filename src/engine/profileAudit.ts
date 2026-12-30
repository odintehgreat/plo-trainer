import {addHud,type HudDecision,type HudRow} from './hudStats.ts'
import {postflopHolding} from './postflopHolding.ts'
import {preflopHolding} from './preflopPolicy.ts'
import {riverCallPrice} from './riverPolicy.ts'
import type {CardCode} from './cards.ts'

/** Offline-only descriptive slices. Never feed revealed holdings of opponents
 * into live play or coaching. One row per dimension plus selected cross-cells;
 * every action shares its row's opportunity denominator. */
export function auditDecision(rows:Record<string,HudRow>,m:HudDecision,hole:CardCode[],board:CardCode[],position:string){
 const s=m.state,n=s.players.length,button=s.players.findIndex(p=>p.id===s.dealerId)
 const order=(id:number)=>(s.players.findIndex(p=>p.id===id)-button+n-1)%n
 // JS remainder can be negative for the button; normalize to last.
 const rank=(id:number)=>(order(id)+n)%n
 const opponents=s.players.filter(p=>!p.folded&&p.id!==m.id)
 const positionLive=opponents.filter(p=>p.remaining>0).every(p=>rank(p.id)<rank(m.id))?'IP':'OOP'
 const crowd=opponents.length===1?'Heads-up':'Multiway'
 const price=riverCallPrice(s,m.call)
 const wager=m.call===0?'Free':price<.15?'Cheap':price<.30?'Medium':'Expensive'
 const legal=m.canAggress?'Aggression legal':'No aggression'
 const initiative=s.initiativeId===m.id?'Own initiative':s.initiativeId===undefined?'No initiative':'Other initiative'
 let holding:string
 if(m.street==='Preflop')holding=preflopHolding(hole).tier
 else {
  const h=postflopHolding(hole,board)!
  holding=h.nuts?'Nuts':h.credibility>=.55?'Credible value':h.nutFlushDraw||h.straightOuts>=8?'Strong draw':h.drawPotential>0?'Other draw':h.boardOnly?'Air / board only':'Marginal made'
 }
 const slices=[m.street,m.street+' | '+position,m.street+' | '+crowd,m.street+' | '+wager,m.street+' | '+legal,m.street+' | '+initiative,m.street+' | '+holding,
  m.street+' | '+holding+' | '+wager+' | '+legal]
 if(m.street!=='Preflop')slices.push(m.street+' | '+positionLive,m.street+' | '+holding+' | '+crowd+' | '+positionLive+' | '+wager+' | '+legal)
 for(const key of new Set(slices)){
  const row=rows[key]??={}
  for(const a of ['fold','check','call','bet','raise'])addHud(row,a,m.action===a)
  addHud(row,'aggression legal',m.canAggress)
 }
}

/** These are relative style contracts, not target frequencies derived from
 * real players. Never declare a pass on a sparse or missing denominator. */
export function compareProfileRate(a:HudRow,b:HudRow,key:string,min=50){
 const x=a[key],y=b[key]
 if(!x||!y||x.opportunities<min||y.opportunities<min)return {metric:key,status:'insufficient' as const,a:x,b:y}
 return {metric:key,status:x.hits/x.opportunities>y.hits/y.opportunities?'aligned' as const:'review' as const,a:x,b:y}
}
