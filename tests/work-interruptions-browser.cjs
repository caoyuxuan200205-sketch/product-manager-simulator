const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click({timeout:90000});
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  await page.evaluate(()=>{
   OfficeMessages.close();OfficeMessages.tick=()=>{};Spine.markRead(state.career);const c=state.career;c.cash=999999;
   Project.createProduct(c,people,{name:'自动切换工作',category:'work',audience:'sales',job:'followup',scope:'focus'});
   const t=c.project.tasks[0];t.effort=100000;Project.assignSeat(c,people,t.id,1,'player');
   state.page='office';Career.clockPause(c);render();OfficeUI.action('floor',{floor:String(Office.locate(c,'player').split(':')[0])});
   OfficeActor.entries().find(a=>a.member.ref==='player').routine.restoreAtWork();OfficeActor.select('player');OfficeActor.advance(0);
  });
  if(await page.locator('[data-fold="life"]').getAttribute('aria-expanded')==='false')await page.locator('[data-fold="life"]').click();
  await page.locator('#office-water').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('#office-water').disabled);
  await page.evaluate(()=>{Career.clock(state.career).paused=false});
  // A genuine click must reach the routine while work and the clock are running.
  await page.locator('#office-water').click();
  assert.equal(await page.evaluate(()=>OfficeActor.snapshot('player').phase),'toPantry');
  const stopped=await page.evaluate(()=>{Career.clockPause(state.career);return state.career.project.tasks[0].progress});
  await page.evaluate(()=>{const c=state.career;c.officeClock.paused=false;Career.clockTick(c,5*60000/90);Career.clockPause(c)});
  assert.equal(await page.evaluate(()=>state.career.project.tasks[0].progress),stopped);
  await page.waitForFunction(()=>document.querySelector('.work-progress-card.is-suspended'));
  assert.equal(await page.evaluate(()=>WorkActivities.sync(state.career).find(a=>a.kind==='project').paused),false);
  await page.evaluate(()=>{const r=OfficeActor.entries().find(a=>a.member.ref==='player').routine;for(let i=0;i<1000&&r.phase!=='working';i++)r.tick(100);OfficeActor.advance(0);const c=state.career;c.officeClock.paused=false;Career.clockTick(c,5*60000/90);Career.clockPause(c)});
  assert(await page.evaluate(p=>state.career.project.tasks[0].progress>p,stopped));
  await page.evaluate(()=>{OfficeActor.select('player');OfficeSocial.quick('player');Career.clock(state.career).paused=false});
  await page.locator('[data-office="social-self-lounge"]').click();
  assert.equal(await page.evaluate(()=>OfficeSocial.isOpen()),false,'self action closes the reading menu so animation can run');
  assert.equal(await page.evaluate(()=>OfficeActor.snapshot('player').phase),'toLounge');
  await page.evaluate(()=>{Career.clockPause(state.career);const r=OfficeActor.entries().find(a=>a.member.ref==='player').routine;for(let i=0;i<1000&&r.phase!=='working';i++)r.tick(100);OfficeActor.advance(0)});
  // Selecting a new focused activity pauses the background assignment, not its manual flag.
  await page.evaluate(()=>WorkActivities.start(state.career,'research',{title:'临时用户访谈'}));
  await page.waitForFunction(()=>document.querySelectorAll('.work-progress-card').length===2);
  await page.waitForFunction(()=>document.querySelector('.work-progress-card.is-suspended .work-auto-hold'));
  assert.equal(await page.locator('.work-auto-hold').first().innerText(),'待续');
  fs.mkdirSync('.shots/work-interruptions',{recursive:true});
  await page.screenshot({path:'.shots/work-interruptions/focused-activity.png'});
  await page.locator('[data-work="manage"]').click();
  assert.match(await page.locator('.work-manager').innerText(),/已自动挂起/);
  await page.locator('#modal [data-action="close"]').first().click();
  await page.evaluate(()=>{const c=state.career;c.officeClock.paused=false;Career.clockTick(c,45*60000/90);Career.clockPause(c)});
  assert.equal(await page.evaluate(()=>WorkActivities.sync(state.career).some(a=>a.kind==='research')),false);
  await page.waitForFunction(()=>!document.querySelector('.work-progress-card.is-suspended'));
  // Manual pause remains an intentional pause through another complete activity.
  await page.locator('.work-progress-card [data-work="toggle"]').click();
  assert.equal(await page.evaluate(()=>WorkActivities.sync(state.career).find(a=>a.kind==='project').paused),true);
  const manual=await page.evaluate(()=>state.career.project.tasks[0].progress);
  await page.evaluate(()=>WorkActivities.start(state.career,'research',{title:'再次访谈'}));
  await page.waitForFunction(()=>document.querySelectorAll('.work-progress-card').length===2);
  await page.evaluate(()=>{const c=state.career;c.officeClock.paused=false;Career.clockTick(c,50*60000/90);Career.clockPause(c)});
  assert.equal(await page.evaluate(()=>state.career.project.tasks[0].progress),manual);
  assert.equal(await page.evaluate(()=>WorkActivities.sync(state.career).find(a=>a.kind==='project').paused),true);
  // The same controls remain usable on a narrow screen.
  await page.setViewportSize({width:390,height:844});await page.locator('[data-work="manage"]').click();
  assert.match(await page.locator('.work-manager').innerText(),/已手动暂停/);
  assert.deepEqual(errors,[]);
  console.log('PASS: native work-time water action, no production while away, automatic return/resume, focused-work suspension and completion, visible status, manual pause preserved and narrow work manager.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
