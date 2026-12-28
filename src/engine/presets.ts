import { presetScenario, type Scenario, type CardSlot } from './scenario.ts'
export interface Preset { name: string; lesson: string; create: () => Scenario }
function spot(hands: CardSlot[][], board: CardSlot[]): Scenario {
  return { seats: hands.map((cards,i)=>({id:i+1,cards:[...cards]})), board:[...board], heroId:1,dealerId:1 }
}
export const presets: Preset[] = [
  {name:'Overpair versus top set',lesson:'Compare an overpair and a set on a connected flop.',create:presetScenario},
  {name:'Top set versus nut flush draw',lesson:'Explore how a made set fares against the ace-high flush draw.',create:()=>spot([['Js','Jd','Ac','4c'],['Ah','Kh','Qc','Td']],['Jh','8h','2s',null,null])},
  {name:'Multiway wrap draw',lesson:'Compare connected straight draws against made hands and competing draws.',create:()=>spot([['Qs','Jh','Td','8c'],['9s','9d','Ac','4h'],['Ah','Kh','7c','6d']],['9h','7h','2s',null,null])},
  {name:'Board royal flush trap',lesson:'A royal flush on the board cannot be played without exactly two hole cards.',create:()=>spot([['9s','8s','2c','3d'],['Ah','Ad','4c','5d']],['As','Ks','Qs','Js','Ts'])},
  {name:'Three-way split pot',lesson:'Three players share the same Broadway straight.',create:()=>spot([['As','Ks','3h','4h'],['Ah','Kh','3d','4d'],['Ad','Kd','5h','6h']],['Qc','Jd','Th','2s','7c'])},
]
