/** Provisional equal-raw-deal benchmark policy. Prefer more independent samples
 * for weak evidence; reserve batching for longer multiway action lines. */
export function responseBatch(live:number,observations:number){
 return live>=6&&observations>=2*(live-1)?4:1
}

export function adaptiveResponseBatch(initial:number,proposals:number,ess:number,future:boolean){
 if(proposals<64)return initial
 if(ess/proposals<.45)return 4
 if(ess/proposals>.85&&!future)return 1
 return initial
}
