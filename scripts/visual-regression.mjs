import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {multiwayShowdown} from '../tests/fixtures/multiwayShowdown.ts'
import {nutValueBetSession} from '../tests/fixtures/nutValueBet.ts'
import {riverWeakCallSession} from '../tests/fixtures/riverWeakCall.ts'
import {premiumAcesSession} from '../tests/fixtures/premiumAces.ts'
import {cappedCallSession} from '../tests/fixtures/cappedCall.ts'
import {exportHistories,parsePokerStarsHand} from '../src/engine/handHistory.ts'
import {importedHistory,sixSeatHistory} from '../tests/fixtures/importedHistory.ts'
import {sessionKey} from '../src/engine/sessionArchive.ts'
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
 if(count===2){
  const sizes=actions.getByRole('group',{name:'Quick pot sizing'})
  const slider=actions.getByRole('slider',{name:'Bet or raise size'})
  for(const [label,expected] of [['⅓ pot','3'],['½ pot','3'],['⅔ pot','4']]){
   await sizes.getByRole('button',{name:label,exact:true}).click()
   assert.equal(await slider.inputValue(),expected)
  }
  assert.equal(await actions.locator('.raise-to-preview').getAttribute('data-street-total'),'5')
  assert.equal(await actions.locator('.raise-to-preview').textContent(),'Raise to 5 chips')
  assert.equal(await table.locator('.pot-label strong').getAttribute('data-chip-value'),'3','Size selection does not commit chips')
  await page.getByLabel('Display amounts').selectOption('bb')
  await sizes.getByRole('button',{name:'⅔ pot',exact:true}).click()
  assert.equal(await slider.inputValue(),'4','BB display does not change raw sizing')
  assert.equal(await actions.locator('.raise-to-preview').textContent(),'Raise to 2.5 BB')
  await page.getByLabel('Display amounts').selectOption('chips')
 }
 await actions.getByRole('button',{name:'Pot / max',exact:true}).click()
 await actions.getByRole('button',{name:/^raise to \d+/i}).click()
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
   await actions.getByRole('button',{name:/^raise to \d+/i}).click()
   const flights=table.locator('.practice-collect-pile')
   // Record real DOM insertions before the click; collection lasts only 340ms.
   await page.evaluate(()=>{window.collectionInsertions=0;const observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node instanceof Element&&node.matches('.practice-collect-pile'))window.collectionInsertions++});observer.observe(document.querySelector('.practice-main .practice-table'),{childList:true,subtree:true})})
   await actions.getByRole('button',{name:/^Call /}).click()
   await page.waitForFunction(()=>window.collectionInsertions===2,{},{timeout:5000})
   await flights.first().waitFor({state:'detached',timeout:5000})
   assert.equal(await table.locator('[data-wager-id]').count(),0)
   assert.equal(await flights.count(),0)
  }finally{await page.close()}
 }
 // Load a real engine-produced checkpoint, then let the hero complete the
 // all-in through the ordinary decision controls. No test-only app route.
 for(const width of [390,1920])for(const motion of ['no-preference','reduce']){
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:motion})
  try{
   const {session,completed,call}=multiwayShowdown()
   await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:sessionKey,value:JSON.stringify(session)})
   await page.goto('http://localhost:4173')
   const table=page.locator('.practice-main .practice-table')
   await table.waitFor()
   const folded=table.locator('[data-seat-id="4"]')
   const markers=table.locator('[data-pot-index]')
   assert.equal(await table.locator('.practice-seat').count(),5)
   assert.equal(await table.locator('.practice-seat:not([data-hero="true"]) [aria-label="Hidden card"]').count(),16)
   assert.equal(await markers.count(),0)
   if(motion==='no-preference')await table.evaluate(root=>{
    // Record transient DOM insertions rather than racing the animation cleanup.
    window.awardTrace={pairs:[],piles:0}
    const capture=node=>{
     if(node.nodeType!==1||!node.matches('[data-award-pot]'))return
     const pair=[Number(node.dataset.awardPot),Number(node.dataset.awardSeat)]
     if(!window.awardTrace.pairs.some(p=>p[0]===pair[0]&&p[1]===pair[1]))window.awardTrace.pairs.push(pair)
     window.awardTrace.piles=Math.max(window.awardTrace.piles,root.querySelectorAll('[data-pot-index] .wager-piles').length)
    }
    new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)capture(node)}).observe(root,{childList:true,subtree:true})
   })
   await page.getByRole('group',{name:'Legal poker actions'}).getByRole('button',{name:new RegExp('^Call '+call)}).click()
   if(motion==='no-preference'){
    await table.locator('.board-label').filter({hasText:'ALL-IN RUNOUT'}).waitFor()
    assert.equal(await folded.locator('[aria-label="Hidden card"]').count(),4)
    assert.equal(await table.locator('.pot-pile-winners').count(),0)
    assert.equal(await page.getByRole('button',{name:'Deal next hand',exact:true}).isVisible(),false)
    await page.waitForFunction(()=>window.awardTrace.pairs.length===3,{},{timeout:10000})
    await table.screenshot({path:'visual-results/side-pots-flight-'+width+'.png'})
   }
   await table.locator('.board-label').filter({hasText:'HAND COMPLETE'}).waitFor({timeout:15000})
   if(motion==='no-preference'){
    const trace=await page.evaluate(()=>window.awardTrace)
    assert.deepEqual(trace.pairs.sort((a,b)=>a[0]-b[0]),[[0,1],[1,2],[2,5]],'Each pot pays its own winner')
    assert.equal(trace.piles,3,'Each pot displays its own chips before awards')
   }
   assert.deepEqual(await markers.evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.potAmount))),[20,18,10])
   assert.deepEqual(await table.locator('.pot-pile-winners').allTextContents(),['→ Player 1','→ Player 2','→ Hero'])
   assert.equal(await markers.locator('.wager-piles').count(),0,'All paid piles clear')
   assert.equal(await folded.locator('[aria-label="Hidden card"]').count(),4,'Folded cards remain private')
   assert.equal(await table.locator('.practice-seat:not([data-seat-id="4"]) [aria-label="Hidden card"]').count(),0)
   for(const p of completed.result.players)assert.equal(Number(await table.locator('[data-seat-id="'+p.id+'"] .seat-stack strong').textContent()),p.stack)
   await page.getByRole('button',{name:'Deal next hand',exact:true}).waitFor()
   const side=table.locator('[data-pot-index="2"]')
   await side.click()
   assert.equal(await side.getAttribute('aria-pressed'),'true')
   assert.deepEqual((await table.locator('[data-pot-eligible="true"]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.seatId)))).sort((a,b)=>a-b),[3,5])
   assert.equal(await folded.locator('[aria-label="Hidden card"]').count(),4)
   await side.press('Space')
   assert.equal(await side.getAttribute('aria-pressed'),'false')
   assert.equal(await table.locator('[data-pot-eligible="true"]').count(),0)
   const geometry=await table.locator('.practice-seat,.board-area').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}))
   for(let i=0;i<geometry.length;i++){const a=geometry[i];assert.ok(a.x>=-2&&a.x+a.w<=width+2,'Side-pot layout overflow');for(let j=i+1;j<geometry.length;j++){const b=geometry[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=2||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=2,'Side-pot presentation overlaps seat')}}
   await table.screenshot({path:'visual-results/side-pots-'+width+'-'+motion+'.png'})
  }finally{await page.close()}
 }
 // Capped river call: 75 projected chips exist, but hero can win only 45.
 // The best possible hand makes the sampled payout deterministic.
 for(const width of [390,1920]){
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
  try{
   await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:sessionKey,value:JSON.stringify(cappedCallSession())})
   await page.goto('http://localhost:4173')
   const table=page.locator('.practice-main .practice-table')
   await page.getByText('Settings',{exact:true}).first().click()
   await page.getByText('Individual opponents',{exact:true}).click()
   assert.equal(await page.getByRole('slider',{name:/wager sizing preference/}).count(),2,'Restored multiway roster retains all opponent editors')
   await page.getByText('Settings',{exact:true}).first().click()
   const headline=page.getByRole('region',{name:'Coach recommendation'})
   await headline.locator('[data-coach-action="call"]').waitFor({timeout:30000})
   assert.match(await headline.textContent(),/nuts/)
   assert.ok((await headline.textContent()).includes('45 chips'))
   assert.equal(await page.getByRole('region',{name:'Decision comparison'}).isVisible(),false,'Decision math starts collapsed')
   assert.equal(await page.getByRole('region',{name:'Selected action opponent predictions'}).isVisible(),false,'Opponent detail starts collapsed')
   assert.equal(await page.locator('.practice-actions .action-ev').count(),0,'No EV numbers on the action buttons')
   await headline.screenshot({path:'visual-results/coach-headline-'+width+'.png'})
   await page.getByText('Detailed analysis',{exact:true}).click()
   const coach=page.getByRole('region',{name:'Pot-aware call coaching'})
   await coach.waitFor()
   assert.equal(await coach.locator('[data-call-eligible]').getAttribute('data-call-eligible'),'45')
   assert.ok((await coach.textContent()).includes('30 not winnable'))
   assert.ok((await coach.textContent()).includes('11.1%'))
   await coach.getByText('40.00',{exact:true}).waitFor({timeout:15000})
   const unit=page.getByLabel('Display amounts')
   await unit.selectOption('bb')
   assert.equal(await table.locator('[data-hero="true"] .seat-stack strong').textContent(),'2.5 BB')
   assert.equal(await table.locator('.pot-label strong').textContent(),'35 BB')
   assert.equal(await table.locator('.pot-label strong').getAttribute('data-chip-value'),'70')
   assert.equal(await coach.locator('[data-call-eligible]').getAttribute('data-call-eligible'),'45')
   assert.ok((await coach.textContent()).includes('22.5 BB'))
   await page.getByRole('group',{name:'Legal poker actions'}).getByRole('button',{name:/^Call 2.5 BB/}).waitFor()
   await coach.getByText('20 BB',{exact:true}).waitFor()
   await page.screenshot({path:'visual-results/capped-call-bb-'+width+'.png'})
   await unit.selectOption('chips')

   const main=table.locator('[data-pot-index="0"]')
   await main.click()
   assert.equal(await table.locator('[data-pot-eligible="true"]').count(),3)
   assert.equal(await table.locator('.practice-seat:not([data-hero="true"]) [aria-label="Hidden card"]').count(),8)
   await table.screenshot({path:'visual-results/capped-call-'+width+'.png'})
   const comparison=page.getByRole('region',{name:'Decision comparison'})
   await comparison.getByText('paired gap margin',{exact:true}).waitFor({timeout:30000})
   await comparison.getByText('Paired action confidence',{exact:true}).click()
   assert.equal(await comparison.locator('details').last().locator('tbody tr').count(),1)
   const sensitivity=page.getByText('Opponent sensitivity',{exact:true}).locator('..')
   await sensitivity.locator(':scope > summary').click({timeout:30000})
   await sensitivity.getByLabel('Opponent',{exact:true}).selectOption('2')
   await sensitivity.locator('.sensitivity-result').waitFor({timeout:30000})
   assert.equal(await sensitivity.locator('tbody tr').count(),2,'Call and fold remain matched across policies')
   assert.ok((await sensitivity.locator('.sensitivity-result').textContent()).includes('gap change'))
   assert.equal(await table.locator('.pot-label strong').getAttribute('data-chip-value'),'70','Sensitivity is read-only')
   await page.getByText('Opponent predictions',{exact:true}).first().click()
   const predictions=page.getByRole('region',{name:'Selected action opponent predictions'})
   await predictions.waitFor()
   assert.equal(await predictions.locator('[data-response-seat]').count(),2)
   assert.ok((await predictions.textContent()).includes('Reached'))
   const beforeFocus=await comparison.textContent()
   const seatFocus=table.locator('[data-seat-id="2"]').getByRole('button',{name:/Focus response coach on/})
   await seatFocus.press('Space')
   assert.equal(await seatFocus.getAttribute('aria-pressed'),'true')
   assert.deepEqual(await predictions.locator('[data-response-seat]').evaluateAll(nodes=>nodes.map(n=>n.dataset.responseSeat)),['2'])
   assert.equal(await comparison.textContent(),beforeFocus,'Focusing does not recalculate whole-field EV')
   const profile=predictions.locator('[data-response-seat="2"] .opponent-profile-snapshot')
   assert.equal(await profile.evaluate(n=>n.open),false,'Profile is optional')
   await profile.locator('summary').click()
   assert.match(await profile.textContent(),/Configured: Balanced/)
   assert.match(await profile.textContent(),/same policy/)
   assert.match(await profile.textContent(),/0 opportunities/)
   assert.equal(await comparison.textContent(),beforeFocus,'Opening profile does not change whole-field EV')
   await predictions.getByRole('button',{name:'All opponents',exact:true}).click()
   assert.equal(await predictions.locator('[data-response-seat]').count(),2)
   const rowFocus=predictions.locator('[data-response-seat="3"]').getByRole('button',{name:/Focus response coach on/})
   await rowFocus.click()
   assert.equal(await table.locator('[data-seat-id="3"]').getAttribute('data-response-focused'),'true')
   assert.deepEqual(await predictions.locator('[data-response-seat]').evaluateAll(nodes=>nodes.map(n=>n.dataset.responseSeat)),['3'])
   await rowFocus.press('Space')
   assert.equal(await predictions.locator('[data-response-seat]').count(),2)
   assert.equal(await table.locator('[data-hero="false"] [aria-label="Hidden card"]').count(),8)
   const sizingOption=sensitivity.getByLabel('Sensitivity tendency').locator('option[value="sizing"]')
   assert.equal(await sizingOption.evaluate(option=>option.disabled),true,'River sizing sweep is unavailable')
   await sensitivity.getByLabel('Sensitivity tendency').selectOption('aggression')
   await sensitivity.locator('.sensitivity-result th').filter({hasText:'More aggressive'}).waitFor({timeout:30000})
   assert.ok((await sensitivity.locator('.sensitivity-result').textContent()).includes('Opponent predictions'))
   await page.screenshot({path:'visual-results/sensitivity-'+width+'.png'})
   await sensitivity.getByRole('button',{name:'Clear',exact:true}).click()
   await sensitivity.locator('.sensitivity-result').waitFor({state:'detached'})

  }finally{await page.close()}
 }
 // A high-card loose-passive villain must not routinely pay off a pot-sized river value bet.
 {
  const page=await browser.newPage({viewport:{width:390,height:1000},reducedMotion:'reduce'})
  try{
   await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:sessionKey,value:JSON.stringify(riverWeakCallSession())})
   await page.goto('http://localhost:4173')
   const actions=page.getByRole('group',{name:'Legal poker actions'})
   await actions.getByRole('button',{name:'Pot / max',exact:true}).click()
   await actions.getByRole('button',{name:'Bet 30',exact:true}).click()
   await page.getByRole('button',{name:'Next opponent action',exact:true}).click()
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.hand?.result,sessionKey)
   const move=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).history.at(-1),sessionKey)
   assert.equal(move.action,'fold')
   assert.equal(move.observation.context.riverPolicy,1)
   assert.equal(await page.locator('.practice-main [data-seat-id="2"] [aria-label="Hidden card"]').count(),4)
  }finally{await page.close()}
 }
 // A river nuts value bet: one poker-sized recommendation, and setting it never wagers chips.
 {
 const page=await browser.newPage({viewport:{width:390,height:1000},reducedMotion:'reduce'})
 try{
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:sessionKey,value:JSON.stringify(nutValueBetSession())})
  await page.goto('http://localhost:4173')
  const headline=page.getByRole('region',{name:'Coach recommendation'}),choice=headline.locator('[data-coach-action="bet"]')
  await choice.waitFor({timeout:30000})
  assert.match(await headline.textContent(),/value.*nuts/i)
  assert.equal(await page.locator('.coach-opponent-disclosure').evaluate(n=>n.open),false,'Default coach remains compact')
  await page.getByText('Opponent predictions',{exact:true}).first().click()
  const profile=page.locator('.opponent-profile-snapshot')
  await profile.locator('summary').click()
  assert.match(await profile.textContent(),/Configured: Custom/)
  assert.match(await profile.textContent(),/Currently weaker hands among calls/)
  await page.getByText('Opponent predictions',{exact:true}).first().click()
  const risk=await choice.getAttribute('data-coach-risk')
  const table=page.locator('.practice-main .practice-table'),before=await table.locator('.pot-label strong').getAttribute('data-chip-value')
  const actions=page.getByRole('group',{name:'Legal poker actions'})
  await headline.getByRole('button',{name:'Set suggested size'}).click()
  assert.equal(await actions.getByRole('slider',{name:'Bet or raise size'}).inputValue(),risk)
  assert.equal(await table.locator('.pot-label strong').getAttribute('data-chip-value'),before)
  assert.equal(await page.locator('.practice-event').textContent(),'Blinds posted · cards dealt')
 }finally{await page.close()}
 }
 // Fit optional preflop sizing target and export a seeded train/holdout report.
 {
 const page=await browser.newPage({viewport:{width:820,height:1000},reducedMotion:'reduce',acceptDownloads:true})
 try{
  await page.goto('http://localhost:4173')
  await page.getByText('Settings',{exact:true}).first().click()
  await page.getByText('Individual opponents',{exact:true}).click()
  await page.getByText('Optional street sizing targets',{exact:true}).click()
  await page.getByLabel('Preflop sizing target',{exact:true}).fill('60')
  await page.getByLabel('Hands per candidate').selectOption('100')
  await page.getByRole('button',{name:/Fit statistical targets/}).click()
  const report=page.getByRole('region',{name:'Calibration report'})
  await report.waitFor({timeout:90000})
  assert.match(await report.textContent(),/independent 200-hand holdout/)
  assert.match(await report.textContent(),/Street sizing/)
  await report.getByText('Preflop class, position, raise tier and stack depth · holdout',{exact:true}).click()
  assert.match(await report.textContent(),/Unraised/)
  const downloadPromise=page.waitForEvent('download',{timeout:15000})
  await report.getByRole('button',{name:'Export calibration report (JSON)'}).click()
  const download=await downloadPromise
  assert.match(download.suggestedFilename(),/^plometry-calibration-seat-2-seed-42\.json$/)
  await report.getByRole('button',{name:'Apply fitted policy weights'}).click()
  await report.waitFor({state:'detached'})
  assert.equal(await page.getByLabel('Preflop sizing target',{exact:true}).inputValue(),'60')
 }finally{await page.close()}
 }
 // Premium aces: the real worker + coach must recommend raising, not limping on the button.
 for(const [kind,width] of [['button',390],['bb',1920],['threeBet',390],['multiway',1920],['capped',390]]){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
 try{
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:sessionKey,value:JSON.stringify(premiumAcesSession(kind))})
  await page.goto('http://localhost:4173')
  const headline=page.getByRole('region',{name:'Coach recommendation'})
  const choice=headline.locator(kind==='capped'?'[data-coach-action="call"]':'[data-coach-action="raise"]')
  await choice.waitFor({timeout:30000})
  const reason=await headline.textContent()
  assert.match(reason,kind==='capped'?/no legal raise/i:/value.*double-suited aces/i)
  if(kind==='button'){
   assert.match(reason,/button heads-up/i)
   assert.match(reason,/top set or either nut flush/i)
  }
  const table=page.locator('.practice-main .practice-table'),before=await table.locator('.pot-label strong').getAttribute('data-chip-value')
  assert.equal(await table.locator('.practice-seat:not([data-hero="true"]) [aria-label="Hidden card"]').count(),kind==='multiway'?20:4)
  if(kind!=='capped'){
   const actions=page.getByRole('group',{name:'Legal poker actions'}),slider=actions.getByRole('slider',{name:'Bet or raise size'})
   const risk=Number(await choice.getAttribute('data-coach-risk'))
   assert.ok(risk>=Number(await slider.getAttribute('min'))&&risk<=Number(await slider.getAttribute('max')))
   const select=headline.getByRole('button',{name:'Set suggested size'})
   if(await select.count())await select.click()
   assert.equal(Number(await slider.inputValue()),risk)
   assert.equal(await table.locator('.pot-label strong').getAttribute('data-chip-value'),before,'Coach size selection is noncommitting')
  }
  console.log('Premium aces:',kind,width,reason)
 }finally{await page.close()}
 }
 // Exact pre-action response snapshot, completed-winner dwell, cancellation and isolated drills.
 for(const motion of ['reduce','no-preference']){
 const page=await browser.newPage({viewport:{width:390,height:1000},reducedMotion:motion})
 try{
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:sessionKey,value:JSON.stringify(riverWeakCallSession())})
  await page.goto('http://localhost:4173')
  const actions=page.getByRole('group',{name:'Legal poker actions'}),next=page.getByRole('button',{name:'Deal next hand',exact:true}),toggle=page.getByLabel('Auto-Deal')
  await actions.getByRole('button',{name:'Pot / max',exact:true}).click()
  await page.getByText('Opponent predictions',{exact:true}).first().click()
  await page.locator('.response-predictions[data-response-risk="30"]').waitFor({timeout:30000})
  await toggle.check()
  await page.evaluate(()=>{
   window.completedAt=null;window.nextAt=null
   const observer=new MutationObserver(()=>{
    if(document.querySelector('.practice-main .board-label')?.textContent==='HAND COMPLETE'&&window.completedAt===null)window.completedAt=performance.now()
    if(document.querySelector('.hand-strip strong')?.textContent==='Hand 2'&&window.nextAt===null)window.nextAt=performance.now()
   })
   observer.observe(document.querySelector('.practice-panel'),{childList:true,subtree:true,characterData:true})
  })
  await actions.getByRole('button',{name:'Bet 30',exact:true}).click()
  await next.waitFor({timeout:30000})
  const predicted=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.at(-1).prediction,sessionKey)
  assert.equal(predicted.risk,30);assert.equal(predicted.action,'bet');assert.ok(predicted.effectiveSamples>0)
  assert.ok(await page.locator('.practice-main .practice-awards').isVisible())
  if(motion==='reduce'){
   // Cancel the pending deal while reviewing; opening another workspace must also suspend it.
   await toggle.uncheck()
   const review=page.getByText(/Review your decisions/).first()
   await review.click()
   await page.getByText('Recorded predictions vs. actual responses',{exact:true}).click()
   assert.ok(await page.locator('.prediction-review tbody').getByRole('cell',{name:'fold',exact:true}).isVisible())
   await toggle.check()
   await page.waitForTimeout(2150)
   assert.equal(await page.locator('.hand-strip strong').textContent(),'Hand 1')
   await review.click()
   await page.getByRole('button',{name:'Preflop drills',exact:true}).click()
   const drill=page.getByRole('group',{name:'Drill legal actions'})
   await drill.getByRole('button',{name:/pot\/max/}).click()
   assert.match(await page.locator('.drill-feedback').textContent(),/top set or either nut flush/)
   await page.getByRole('button',{name:'Next scenario'}).click()
   assert.equal(await page.locator('.drill-feedback').count(),0)
   await page.waitForTimeout(2150)
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).number,sessionKey),1)
   await page.getByRole('button',{name:'Practice',exact:true}).click()
  }
  await page.waitForFunction(()=>window.nextAt!==null,{},{timeout:30000})
  const elapsed=await page.evaluate(()=>window.nextAt-window.completedAt)
  assert.ok(elapsed>=1950,'Winner must stay displayed for at least two seconds (observed '+elapsed+'ms)')
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),sessionKey)
  assert.equal(saved.number,2);assert.equal(saved.archive.length,1);assert.equal(saved.autoDeal,true)
  assert.equal(saved.archive[0].checkpoints.at(-1).prediction.risk,30)
  await toggle.uncheck()
 }finally{await page.close()}
 }
 for(const width of [390,820,1440]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'})
 let page=await context.newPage()
 await page.goto('http://localhost:4173')
 await page.getByText('Settings',{exact:true}).first().click()
 await page.getByLabel('Continuous session').check()
 await page.getByLabel('Practice seed').fill('17')
 if(width===390){
  await page.getByText('Individual opponents',{exact:true}).click()
  const preference=page.getByRole('slider',{name:/wager sizing preference/}).first()
  await preference.press('End')
  assert.equal(await preference.inputValue(),'100')
 }
 await page.getByRole('button',{name:'Deal hand',exact:true}).click()
 if(width===390){
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.overrides[2]?.sizingBias===1,sessionKey)
  // Reopen within the same storage context; WebKit previously errored during reload while a worker was active.
  await page.close();page=await context.newPage();await page.goto('http://localhost:4173')
  await page.getByText('Settings',{exact:true}).first().click()
  await page.getByText('Individual opponents',{exact:true}).click()
  const preference=page.getByRole('slider',{name:/wager sizing preference/}).first()
  assert.equal(await preference.inputValue(),'100')
  assert.equal(await preference.isDisabled(),true)
  await page.getByRole('button',{name:'Resume',exact:true}).click()
 }
 await page.locator('.playback-controls select').selectOption('0')
 const table=page.locator('.practice-main .practice-table')
 if(width===390){
  const buttons=page.getByRole('group',{name:'Legal poker actions'})
  const sizes=buttons.getByRole('group',{name:'Quick pot sizing'})
  await sizes.getByRole('button',{name:'Pot / max',exact:true}).click()
  const predictions=page.getByRole('region',{name:'Selected action opponent predictions'})
  const raw=await buttons.getByRole('slider',{name:'Bet or raise size'}).inputValue()
  await page.getByText('Opponent predictions',{exact:true}).first().click()
  await page.locator('.response-predictions[data-response-risk="'+raw+'"]').waitFor({timeout:30000})
  const probabilities=await predictions.locator('.response-prediction-bar').first().locator('[data-probability]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.probability)))
  assert.ok(probabilities.length>=3&&Math.abs(probabilities.reduce((sum,n)=>sum+n,0)-1)<1e-6)
  assert.equal(await table.locator('.pot-label strong').getAttribute('data-chip-value'),'3')
 }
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
 await context.close()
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
 const historyPage=await browser.newPage({viewport:{width:390,height:1000},reducedMotion:'reduce'})
 try{
  await historyPage.goto('http://localhost:4173')
  await historyPage.getByRole('button',{name:'Hand histories',exact:true}).click()
  await historyPage.getByLabel('Paste hand histories').fill(importedHistory)
  await historyPage.getByRole('button',{name:'Import histories',exact:true}).click()
  await historyPage.getByText('1 imported · 0 duplicates · 0 rejected',{exact:true}).waitFor()
  await historyPage.getByText('Coach an imported decision',{exact:true}).click()
  await historyPage.getByLabel('Imported decision',{exact:true}).selectOption('3')
  const importedTable=historyPage.locator('.history-lab .practice-table')
  await importedTable.locator('.board-label').filter({hasText:/flop/i}).waitFor()
  assert.equal(await importedTable.locator('.practice-seat:not([data-hero="true"]) [aria-label="Hidden card"]').count(),4)
  await historyPage.getByRole('button',{name:'Reveal original choice'}).click()
  await historyPage.getByText(/Original action: bet 4.00 BB/).waitFor()
  await historyPage.getByText('Coach an imported decision',{exact:true}).click()
  await historyPage.getByText(/^Study real forum hands \(\d+\)$/).click()
  await historyPage.locator('.history-lab .practice-table .pot-label strong[data-chip-value="10000"]').waitFor()
  await historyPage.getByLabel('Forum case hand').selectOption('hu-full-house')
  await historyPage.locator('.history-lab .practice-table .pot-label strong[data-chip-value="108000"]').waitFor()
  assert.equal(await historyPage.getByText(/Reported result:/).count(),0)
  await historyPage.getByRole('button',{name:'Call 108.00 BB',exact:true}).click()
  const initialStyle=await historyPage.getByLabel('Forum case villain').inputValue()
  await historyPage.getByLabel('Case decision confidence').selectOption('Low')
  await historyPage.getByRole('button',{name:'Record decision',exact:true}).click()
  await historyPage.getByRole('button',{name:'Decision recorded',exact:true}).waitFor()
  await historyPage.getByRole('button',{name:'Reveal original choice',exact:true}).click()
  await historyPage.getByText(/Original action: call 108.00 BB added/).waitFor()
  await historyPage.getByRole('button',{name:'Reveal reported result',exact:true}).click()
  await historyPage.getByText(/Reported result:/).waitFor()
  await historyPage.getByText('My case-study journal (1)',{exact:true}).click()
  await historyPage.getByRole('button',{name:/^Retry vs/}).click()
  assert.notEqual(await historyPage.getByLabel('Forum case villain').inputValue(),initialStyle)
  assert.equal(await historyPage.getByText(/Reported result:/).count(),0)
  assert.equal(await historyPage.getByRole('button',{name:'Record decision',exact:true}).count(),0)
  await historyPage.getByLabel('Forum case decision').selectOption('0')
  await historyPage.locator('.history-lab .practice-table .board-label').filter({hasText:/preflop/i}).waitFor()
  assert.equal(await historyPage.getByText(/Reported result:/).count(),0)
  await historyPage.getByLabel('Forum case concept').selectOption('Multiway draws')
  assert.equal(await historyPage.getByLabel('Forum case hand').inputValue(),'three-way-draw')
  await historyPage.getByText(/^Study real forum hands \(\d+\)$/).click()
  await historyPage.getByText('Opponent league',{exact:true}).click()
  await historyPage.getByLabel('League opposing field').selectOption('Balanced')
  await historyPage.getByLabel('League independent deals').fill('2')
  await historyPage.getByRole('button',{name:/Run league/}).click()
  await historyPage.getByRole('region',{name:'Opponent league results'}).waitFor({timeout:30000})
  await historyPage.getByRole('button',{name:'Tight-passive vs Balanced',exact:true}).waitFor()
  const normalized=JSON.stringify(exportHistories([parsePokerStarsHand(sixSeatHistory,'visual-test')]))
  const file={name:'histories.json',mimeType:'application/json',buffer:Buffer.from(normalized)}
  await historyPage.getByLabel('Restore normalized JSON').setInputFiles(file)
  await historyPage.getByText(/2 validated hands/).waitFor()
  await historyPage.getByText('1 imported · 0 duplicates · 0 rejected',{exact:true}).waitFor()
  await historyPage.getByLabel('Restore normalized JSON').setInputFiles(file)
  await historyPage.getByText('0 imported · 1 duplicates · 0 rejected',{exact:true}).waitFor()
  await historyPage.getByText('Empirical player fit and chronological holdout',{exact:true}).click()
  await historyPage.getByLabel('Empirical baseline samples').selectOption('12')
  await historyPage.getByRole('button',{name:'Evaluate chronological holdout',exact:true}).click()
  await historyPage.getByRole('region',{name:'Empirical holdout results'}).waitFor({timeout:30000})
  await historyPage.getByLabel('Empirical score breakdown').selectOption('Street: Preflop')
  await historyPage.getByText('Inspect held-out decision evidence',{exact:true}).click()
  await historyPage.getByLabel('Empirical held-out decision').selectOption('0')
  await historyPage.getByText(/Observed later-hand action:/).waitFor()
  await historyPage.screenshot({path:'visual-results/hand-history-lab.png',fullPage:true})
  await historyPage.reload()
  await historyPage.getByRole('button',{name:'Hand histories',exact:true}).click()
  await historyPage.getByText(/^Study real forum hands \(\d+\)$/).click()
  await historyPage.getByText('My case-study journal (1)',{exact:true}).click()
  await historyPage.getByRole('button',{name:/^Retry vs/}).waitFor()
 }finally{await historyPage.close()}
 assert.deepEqual(failures,[],'Multiway layout failures')
}finally{await browser.close()}
