import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('visual-results',{recursive:true})
const engine=process.argv[2]==='webkit'?webkit:chromium
const browser=await engine.launch({headless:true})
async function verifyWagers(table){
 assert.equal(await table.locator('.practice-seat [data-wager-id]').count(),0,'No chip stacks inside player boxes')
 const geometry=await table.evaluate(root=>{
  const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}
  const board=rect(root.querySelector('.board-area')),felt=rect(root.querySelector('.felt-inner'))
  const seats=[...root.querySelectorAll('[data-seat-id]')].map(n=>({id:n.dataset.seatId,box:rect(n)}))
  const wagers=[...root.querySelectorAll('[data-wager-id]')].map(n=>({id:n.dataset.wagerId,box:rect(n),amount:Number(n.querySelector('.wager-amount').textContent),chips:n.querySelectorAll('.wager-disc').length}))
  return {board,felt,seats,wagers}
 })
 const {board,felt,seats,wagers}=geometry
 const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2})
 const distance=(a,b)=>Math.hypot(center(a).x-center(b).x,center(a).y-center(b).y)
 const overlap=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>2
 for(const w of wagers){
  const seat=seats.find(s=>s.id===w.id)
  assert.ok(seat&&w.amount>0&&w.chips>=1&&w.chips<=12,'Valid seat-specific wager and bounded chip count')
  assert.ok(w.box.x>=felt.x-2&&w.box.x+w.box.w<=felt.x+felt.w+2&&w.box.y>=felt.y-2&&w.box.y+w.box.h<=felt.y+felt.h+2,'Wager remains within felt')
  assert.ok(distance(w.box,board)<distance(seat.box,board),'Wager is closer to community cards than its seat')
  assert.ok(!overlap(w.box,board)&&seats.every(s=>!overlap(w.box,s.box)),'Wager does not overlap board or any seat')
 }
 for(let i=0;i<wagers.length;i++)for(let j=i+1;j<wagers.length;j++)assert.ok(!overlap(wagers[i].box,wagers[j].box),'Wager stacks do not overlap')
 return wagers
}
try{
 const failures=[]
 for(const width of [390,820,1440,1920])for(let count=2;count<=10;count++){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
 try{
 await page.goto('http://localhost:4173')
 const setup=page.locator('.practice-workspace details').first();await setup.locator(':scope > summary').click()
 for(let n=2;n<count;n++)await setup.getByRole('button',{name:'Add player',exact:true}).click()
 await setup.locator(':scope > summary').click()
 await page.getByText('Settings',{exact:true}).first().click()
 await page.getByLabel('Manual mode').check()
 await page.getByLabel('Practice seed').fill('17')
 await page.getByRole('button',{name:'Deal hand',exact:true}).click()
 const table=page.locator('.practice-main .practice-table');await table.waitFor()
 assert.equal(await table.locator('.practice-seat').count(),count)
 const boxes=await table.locator('.practice-seat,.board-area').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}))
 for(let i=0;i<boxes.length;i++){const a=boxes[i];assert.ok(a.x>=-2&&a.x+a.w<=width+2,'Horizontal overflow');for(let j=i+1;j<boxes.length;j++){const b=boxes[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=2||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=2,'Seat/board overlap')}}
 assert.equal(await table.locator('[data-hero=true] .hole-cards [role=img]').count(),4)
 assert.ok(await page.locator('.practice-actions button').first().isVisible())
 const blinds=(await verifyWagers(table)).sort((a,b)=>a.amount-b.amount)
 assert.deepEqual(blinds.map(w=>w.amount),[1,2],'Exact blind contributions')
 assert.ok(blinds[0].chips<blinds[1].chips,'Big blind visually larger than small blind')
 const actions=page.getByRole('group',{name:'Legal poker actions'})
 await actions.getByRole('button',{name:'Pot / max',exact:true}).click()
 await actions.getByRole('button',{name:/^raise \d+$/i}).click()
 const afterRaise=await verifyWagers(table)
 assert.ok(Math.max(...afterRaise.map(w=>w.chips))>blinds[1].chips,'A larger wager makes a larger chip pile')
 await table.screenshot({path:'visual-results/wagers-'+width+'-'+count+'.png'})
 if(count===2){
  await actions.getByRole('button',{name:/^Call /}).click()
  await table.locator('.board-label').filter({hasText:'Flop'}).waitFor()
  assert.equal(await table.locator('[data-wager-id]').count(),0,'Street transition clears wager piles')
  assert.equal(await table.locator('.practice-collect-pile').count(),0,'Reduced motion skips collection flights')
 }
 }catch(e){failures.push(width+'px / '+count+' seats: '+e.message)}finally{await page.screenshot({path:'visual-results/stress-'+width+'-'+count+'.png',fullPage:true}).catch(()=>{});await page.close()}
 }
 if(failures.length)console.error(failures.join('\n'))
 // Real animated, deterministic heads-up round: the final call collects both
 // piles, including the chips that were not visible before the call.
 for(const width of [390,1920]){
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'no-preference'})
  try{
   await page.goto('http://localhost:4173')
   await page.getByText('Settings',{exact:true}).first().click()
   await page.getByLabel('Manual mode').check()
   await page.getByLabel('Practice seed').fill('17')
   await page.getByRole('button',{name:'Deal hand',exact:true}).click()
   const table=page.locator('.practice-main .practice-table')
   const actions=page.getByRole('group',{name:'Legal poker actions'})
   await actions.getByRole('button',{name:'Pot / max',exact:true}).click()
   await actions.getByRole('button',{name:/^raise \d+$/i}).click()
   const flights=table.locator('.practice-collect-pile')
   await Promise.all([flights.first().waitFor({state:'attached',timeout:5000}),actions.getByRole('button',{name:/^Call /}).click()])
   assert.equal(await flights.count(),2,'Both chip stacks animate into the pot')
   await flights.first().waitFor({state:'detached',timeout:5000})
   assert.equal(await table.locator('[data-wager-id]').count(),0)
   assert.equal(await flights.count(),0)
  }finally{await page.close()}
 }
 for(const width of [390,820,1440]){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
 await page.goto('http://localhost:4173')
 await page.getByText('Settings',{exact:true}).first().click()
 await page.getByLabel('Continuous session').check()
 await page.getByLabel('Practice seed').fill('17')
 await page.getByRole('button',{name:'Deal hand',exact:true}).click()
 await page.locator('.playback-controls select').selectOption('0')
 const table=page.locator('.practice-main .practice-table')
 for(let hand=1;hand<=3;hand++){
 await table.locator('[data-hero="true"]').waitFor()
 const hero=await table.locator('[data-hero="true"]').boundingBox(),board=await table.locator('.board-area').boundingBox()
 assert.ok(hero&&board&&hero.y+hero.height/2>board.y+board.height/2,'Hero must remain below board: '+width+' hand '+hand)
 assert.ok(hero.y>=board.y+board.height-2,'Hero and board overlap: '+width+' hand '+hand)
 await table.screenshot({path:'visual-results/'+width+'-hand-'+hand+'.png'})
 const fold=page.locator('.practice-actions button').first(),next=page.getByRole('button',{name:'Deal next hand',exact:true})
 await fold.or(next).first().waitFor({timeout:30000})
 if(await fold.isVisible())await fold.click()
 await next.waitFor({timeout:30000})
 if(hand<3)await next.click({timeout:30000})
 }
 await page.close()
 const showdown=await browser.newPage({viewport:{width,height:1000},reducedMotion:'no-preference'})
 await showdown.goto('http://localhost:4173')
 await showdown.getByText('Settings',{exact:true}).first().click()
 await showdown.getByLabel('Bot style').selectOption('Loose-passive')
 await showdown.getByLabel('Practice seed').fill('17')
 await showdown.getByRole('button',{name:'Deal hand',exact:true}).click()
 await showdown.locator('.playback-controls select').selectOption('200')
 const live=showdown.locator('.practice-main .practice-table')
 for(let i=0;i<30;i++){
 const done=live.locator('.practice-awards'),action=showdown.getByRole('group',{name:'Legal poker actions'}).getByRole('button',{name:/^(Check|Call)/})
 await done.or(action).first().waitFor({timeout:30000})
 if(await done.isVisible())break
 await action.click()
 }
 await live.locator('.practice-awards').waitFor({timeout:30000})
 await live.locator('.board-label').filter({hasText:'HAND COMPLETE'}).waitFor({timeout:30000})
 await live.screenshot({path:'visual-results/'+width+'-settlement.png'})
 await showdown.close()
 }
 assert.deepEqual(failures,[],'Multiway layout failures')
}finally{await browser.close()}
