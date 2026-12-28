import {createContext,useContext} from 'react'
import {displayChips,type ChipUnit} from '../engine/chipDisplay'
export const ChipDisplayContext=createContext<ChipUnit>('chips')
export function useChipDisplay(bigBlind:number){
 const unit=useContext(ChipDisplayContext)
 return {unit,format:(value:number,precision=2)=>displayChips(value,bigBlind,unit,precision),amount:(value:number,precision=2)=>displayChips(value,bigBlind,unit,precision)+(unit==='chips'?' chips':'')}
}
