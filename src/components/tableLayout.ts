/** Clockwise ring slots, relative to hero. Grid cells reserve space for the
 * board and inward wagers instead of positioning them over one another. */
const slots=[
 {gridRow:3,gridColumn:'5 / span 2',facing:'up'},
 {gridRow:3,gridColumn:'9 / span 2',facing:'up'},
 {gridRow:2,gridColumn:'8 / span 3',facing:'left'},
 {gridRow:1,gridColumn:'9 / span 2',facing:'down'},
 {gridRow:1,gridColumn:'7 / span 2',facing:'down'},
 {gridRow:1,gridColumn:'5 / span 2',facing:'down'},
 {gridRow:1,gridColumn:'3 / span 2',facing:'down'},
 {gridRow:1,gridColumn:'1 / span 2',facing:'down'},
 {gridRow:2,gridColumn:'1 / span 3',facing:'right'},
 {gridRow:3,gridColumn:'1 / span 2',facing:'up'},
] as const
const rings:Record<number,number[]>={
 2:[0,5],3:[0,3,7],4:[0,2,5,8],5:[0,2,4,6,8],
 6:[0,1,3,5,7,9],7:[0,1,2,4,6,8,9],
 8:[0,1,2,3,5,7,8,9],9:[0,1,2,3,4,6,7,8,9],
 10:[0,1,2,3,4,5,6,7,8,9],
}
export function tableSeatPlacement(count:number,index:number){
 const ring=rings[count]
 if(!ring||index<0||index>=count)throw Error('Invalid seat placement')
 return slots[ring[index]]
}
