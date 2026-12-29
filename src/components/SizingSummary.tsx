import {meanSizing,type SizingSummary as Summary} from '../engine/sizingStats'
export function SizingSummary({row}:{row:Summary|undefined}){
 const mean=meanSizing(row)
 return <span>{mean===null?'No flexible sizing samples':<><strong>{Math.round(mean*100)}%</strong> mean legal-range size ({row!.flexible} flexible)</>}{!!row?.fixed&&<> · {row.fixed} fixed</>}{!!row?.unknown&&<> · {row.unknown} missing bounds</>}</span>
}
