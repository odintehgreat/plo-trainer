import {madeHolding,type RiverHolding} from './riverPolicy.ts'
import {bestMadeHand,type MadeHand} from './madeHand.ts'
import {drawFeatures} from './drawFeatures.ts'
import type {CardCode} from './cards.ts'

export interface PostflopHolding extends RiverHolding {
 flushDraw:boolean;nutFlushDraw:boolean;straightOuts:number;drawPotential:number;redraw:boolean
}
/** Own four cards and the visible board only. Draw completions are not
 * necessarily winning outs; potential is a conservative heuristic, not equity. */
export function postflopHolding(hole:CardCode[],board:CardCode[],made?:MadeHand|null):PostflopHolding|null{
 made??=bestMadeHand(hole,board)
 const h=madeHolding(hole,board,made)
 if(!h)return null
 const d=drawFeatures(hole,board,h.category)
 const paired=new Set(board.map(c=>c[0])).size<board.length,flushPossible=board.some(c=>board.filter(x=>x[1]===c[1]).length>=3)
 const flush=d.flush?(d.nutFlush?.23:.13):0
 const straight=Math.min(.32,d.straightOuts*.016)*(flushPossible?.55:1)
 const drawPotential=Math.min(.45,flush+straight)*(paired?.65:1)*(board.length===4?.72:1)
 const redraw=board.length<5&&((h.category>=2&&d.flush)||(h.category>=3&&d.straightOuts>0)||(h.category===3&&!paired))
 return {...h,flushDraw:d.flush,nutFlushDraw:d.nutFlush,straightOuts:d.straightOuts,drawPotential,redraw}
}
