import type {BotMove} from './bots.ts'
import {streets,type Street} from './betting.ts'
import {position} from './scenario.ts'
import type {ArchivedHand} from './sessionArchive.ts'

export interface SizingSummary {flexible:number;fixed:number;unknown:number;positionSum:number}
export type SizingRows=Record<number,Record<'All'|Street,SizingSummary>>
const empty=():SizingSummary=>({flexible:0,fixed:0,unknown:0,positionSum:0})

/** Additional-chip legal interval at the moment of the action. Old bot observations
 * already carry this; old manual actions without bounds are not reconstructible here. */
export function sizingPosition(move:BotMove){
 if(move.action!=='bet'&&move.action!=='raise')return null
 const bounds=move.sizing??move.observation?.context.sizing
 if(!bounds||![bounds.min,bounds.max,move.amount].every(Number.isSafeInteger)||bounds.min<0||bounds.max<bounds.min||move.amount<bounds.min||move.amount>bounds.max)return {kind:'unknown'} as const
 if(bounds.max===bounds.min)return {kind:'fixed'} as const
 return {kind:'flexible',position:(move.amount-bounds.min)/(bounds.max-bounds.min)} as const
}

/** Completed retained hands; equally weight each flexible aggressive action, not chips or hands. */
export function observedSizing(hands:ArchivedHand[],filterPosition?:string):SizingRows{
 const rows:SizingRows={}
 for(const {hand,history} of hands){
  if(!hand.result)continue
  for(const p of hand.betting.players){
   if(filterPosition&&position(hand.scenario,p.id)!==filterPosition)continue
   const row=rows[p.id]??={All:empty(),Preflop:empty(),Flop:empty(),Turn:empty(),River:empty()}
   for(const m of history){
    if(m.id!==p.id||!streets.includes(m.street as Street))continue
    const size=sizingPosition(m)
    if(!size)continue
    for(const summary of [row.All,row[m.street as Street]]){
     summary[size.kind]++
     if(size.kind==='flexible')summary.positionSum+=size.position
    }
   }
  }
 }
 return rows
}
export function meanSizing(row:SizingSummary|undefined){
 return row?.flexible?row.positionSum/row.flexible:null
}
