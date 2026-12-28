import type {ActionEstimate,PairedActionGap} from './actionRecommendation.ts'

type Candidate=Pick<ActionEstimate,'action'|'risk'>
/** All unordered pairs, including the virtual fold when facing a wager.
 * Stable weighted means and squared-weight centered moments; constant memory
 * in the number of proposals. No extra simulation paths. */
export function pairedActionMoments(candidates:Candidate[]){
 const pairs=candidates.flatMap((_,i)=>candidates.slice(i+1).map((__,j)=>({i,j:i+j+1,mean:0,mean2:0,m2:0})))
 let total=0,squares=0
 return {
  rescale(scale:number){
   total*=scale;squares*=scale*scale
   for(const p of pairs)p.m2*=scale*scale
   if(!total)for(const p of pairs)p.mean=0
   if(!squares)for(const p of pairs){p.mean2=0;p.m2=0}
  },
  add(payoffs:number[],w:number){
   if(payoffs.length!==candidates.length)throw Error('Incomplete paired action sample')
   if(w<=0)return
   const w2=w*w
   total+=w;squares+=w2
   for(const p of pairs){
    const d=payoffs[p.i]-payoffs[p.j]
    p.mean+=w/total*(d-p.mean)
    if(w2>0){const old=d-p.mean2;p.mean2+=w2/squares*old;p.m2+=w2*old*(d-p.mean2)}
   }
  },
  finish():PairedActionGap[][]{
   const result:PairedActionGap[][]=candidates.map(()=>[])
   // 3 normal SE covers up to 15 two-sided comparisons by union bound;
   // approximate only (importance sampling, adaptive stopping, model bias).
   const multiplier=pairs.length<=1?2:pairs.length<=15?3:Math.sqrt(2*Math.log(2*pairs.length/.05))
   for(const p of pairs){
    const margin=multiplier*Math.sqrt(Math.max(0,p.m2+squares*(p.mean2-p.mean)**2))/total
    result[p.i].push({...candidates[p.j],gap:p.mean,margin})
    result[p.j].push({...candidates[p.i],gap:-p.mean,margin})
   }
   return result
  }
 }
}
