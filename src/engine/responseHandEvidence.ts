import {bestMadeHand,compareRanks} from './madeHand.ts'
import {drawFeatures} from './posteriorRanges.ts'
import type {CardCode} from './cards.ts'

export type HandEvidence={drawEffectiveSamples:number;drawFoldRate:number;drawFoldPath:number;callEffectiveSamples:number;worseAmongCalls:number;worseCallPath:number}
export type HandEvidenceMoments={draw:number;draw2:number;drawFold:number;call:number;call2:number;worseCall:number}
export type SampleHolding={draw:boolean;worse:boolean}
export const emptyHandEvidence=():HandEvidenceMoments=>({draw:0,draw2:0,drawFold:0,call:0,call2:0,worseCall:0})
/** Current legal PLO made rank only; direct draw completions need not be winning outs. */
export function classifyHolding(hole:CardCode[],board:CardCode[],heroRank:ReturnType<typeof bestMadeHand>):SampleHolding|null{
 const made=bestMadeHand(hole,board)
 if(!made||!heroRank)return null
 const d=drawFeatures(hole,board,made.rank[0])
 return {draw:d.flush||d.straightOuts>0,worse:compareRanks(made.rank,heroRank.rank)<0}
}
export function rescaleHandEvidence(m:HandEvidenceMoments,scale:number){
 m.draw*=scale;m.draw2*=scale*scale;m.drawFold*=scale;m.call*=scale;m.call2*=scale*scale;m.worseCall*=scale
}
export function addHandEvidence(m:HandEvidenceMoments,h:SampleHolding|null,action:string,w:number){
 if(!h)return
 if(h.draw){m.draw+=w;m.draw2+=w*w;if(action==='fold')m.drawFold+=w}
 if(action==='call'){m.call+=w;m.call2+=w*w;if(h.worse)m.worseCall+=w}
}
export function finishHandEvidence(m:HandEvidenceMoments,total:number):HandEvidence{
 return {drawEffectiveSamples:m.draw2?m.draw*m.draw/m.draw2:0,drawFoldRate:m.draw?m.drawFold/m.draw:0,drawFoldPath:m.drawFold/total,callEffectiveSamples:m.call2?m.call*m.call/m.call2:0,worseAmongCalls:m.call?m.worseCall/m.call:0,worseCallPath:m.worseCall/total}
}
