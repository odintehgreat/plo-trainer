import assert from 'node:assert/strict'
import {test} from 'node:test'
import {tableSeatPlacement} from '../src/components/tableLayout.ts'
test('all 2–10 seat rings preserve hero and reserve center board cells',()=>{
 for(let n=2;n<=10;n++){
  const occupied=new Set<string>()
  for(let i=0;i<n;i++){
   const p=tableSeatPlacement(n,i)
   if(i===0)assert.deepEqual(p,{gridRow:3,gridColumn:'5 / span 2',facing:'up'})
   const [start,span]=p.gridColumn.match(/\d+/g)!.map(Number)
   for(let col=start;col<start+span;col++){
    assert.ok(!(p.gridRow===2&&col>=4&&col<=7))
    const key=p.gridRow+':'+col;assert.ok(!occupied.has(key));occupied.add(key)
   }
  }
 }
})
