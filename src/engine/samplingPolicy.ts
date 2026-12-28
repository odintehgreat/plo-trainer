/** Provisional equal-raw-deal benchmark policy. Prefer more independent samples
 * for weak evidence; reserve batching for longer multiway action lines. */
export function responseBatch(live:number,observations:number){
 return live>=6&&observations>=2*(live-1)?4:1
}
