import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('visual-results',{recursive:true})
const engine=process.argv[2]==='webkit'?webkit:chromium
const browser=await engine.launch({headless:true})
try{
 const failures=[]
 for(const width of [390,820,1440])for(let count=2;count<=10;count++){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
 try{
 await page.goto('http://localhost:4173')
 const setup=page.locator('.practice-workspace details').first();await setup.locator('summary').click()
 for(let n=2;n<count;n++)await setup.getByRole('button',{name:'Add player',exact:true}).click()
 await setup.locator('summary').click()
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
 }catch(e){failures.push(width+'px / '+count+' seats: '+e.message)}finally{await page.screenshot({path:'visual-results/stress-'+width+'-'+count+'.png',fullPage:true}).catch(()=>{});await page.close()}
 }
 if(failures.length)console.error(failures.join('\n'))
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
