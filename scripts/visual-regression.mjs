import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('visual-results',{recursive:true})
const engine=process.argv[2]==='webkit'?webkit:chromium
const browser=await engine.launch({headless:true})
try{
 for(const width of [390,820,1440]){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
 await page.goto('http://localhost:4173')
 await page.getByText('Settings',{exact:true}).first().click()
 await page.getByLabel('Continuous session').check()
 await page.getByRole('button',{name:'Deal hand',exact:true}).click()
 await page.getByLabel('Speed',{exact:true}).selectOption('0')
 const table=page.locator('.practice-main .practice-table')
 for(let hand=1;hand<=3;hand++){
 await table.locator('[data-hero="true"]').waitFor()
 const hero=await table.locator('[data-hero="true"]').boundingBox(),board=await table.locator('.board-area').boundingBox()
 assert.ok(hero&&board&&hero.y+hero.height/2>board.y+board.height/2,'Hero must remain below board: '+width+' hand '+hand)
 assert.ok(hero.y>=board.y+board.height-2,'Hero and board overlap: '+width+' hand '+hand)
 await table.screenshot({path:'visual-results/'+width+'-hand-'+hand+'.png'})
 await page.getByRole('group',{name:'Legal poker actions'}).getByRole('button',{name:/^Fold/}).click({timeout:30000})
 await page.getByRole('button',{name:'Deal next hand',exact:true}).click({timeout:30000})
 }
 await page.close()
 }
}finally{await browser.close()}
