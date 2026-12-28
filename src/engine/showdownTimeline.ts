/** Pure timing contract for presentation; settlement itself stays atomic. */
export function showdownTimeline(opponents:number,pots:number,animate:boolean){
 const revealMs=animate?opponents*300:0
 const awardMs=animate&&pots>0?650+(pots-1)*350:0
 return {revealMs,awardMs,completeMs:revealMs+awardMs}
}
