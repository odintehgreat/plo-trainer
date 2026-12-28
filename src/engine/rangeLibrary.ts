import { validRangeRules,type RangeRule } from './ranges.ts'
export interface SavedRange {name:string;rules:RangeRule[]}
export const RANGE_LIBRARY_KEY='plometry.ranges.v1'
export function exportRanges(ranges:SavedRange[]):string{
 return JSON.stringify({format:'plometry.ranges',version:1,ranges},null,2)
}
export function importRanges(raw:string):SavedRange[]{
 const data=JSON.parse(raw)
 if(data?.format!=='plometry.ranges'||data.version!==1||!Array.isArray(data.ranges)||data.ranges.length>1000||!data.ranges.every((r:SavedRange)=>r&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=120&&validRangeRules(r.rules)))throw Error('Invalid range library file')
 return data.ranges
}
