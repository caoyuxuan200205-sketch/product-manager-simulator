const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/product-revenue');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 const initial=await page.evaluate(()=>{
   const c=state.career;Career.clock(c).paused=true;Career.clock(c).minute=540;OfficeMessages.tick=()=>{};
   Project.createProduct(c,people,{name:'营收测试产品',category:'work',audience:'sales',job:'followup',scope:'focus'});
   const pr=c.project;for(const t of pr.tasks){t.status='已验收';t.finalQuality=90;t.participants=[];}
   Project.finish(c,people);const after=c.cash;ProductRevenue.ensure(c);if(c.cash!==after)throw Error('Release render duplicated reward');
   people[0].state='已入职';people[0].offer={salary:200};people[0].joinedDay=c.day;Mindset.ensure(c,people);MemberWelcome.ensure(c,people);for(const m of Object.values(c.memberMeetings||{}))m.autoSeen=true;delete c.activeWelcomeMember;document.querySelector("#modal").close();
   pr.tasks[0].participants=[0,'player'];Office.ensure(c,people);Office.assign(c,people,3,'C02','talent:0');state.page='office';OfficeUI.showFloor(3);render();
   for(const a of OfficeActor.entries())a.routine.restoreAtWork();OfficeActor.advance(0);persistCareer();
   return {cash:c.cash,expected:ProductRevenue.summary(c).expected};
 });
 await page.locator('[data-office="fit"]').click();await page.waitForTimeout(700);
 await page.evaluate(()=>{const c=state.career;Career.clock(c).paused=false;Career.clockTick(c,24000);Career.clock(c).paused=true;});
 assert.ok(await page.evaluate(()=>state.career.cash)>initial.cash);
 assert.equal(await page.locator('.revenue-pop').count(),1);
 assert.equal(await page.locator('.tb-cash>strong').innerText(),await page.evaluate(()=>'¥'+state.career.cash.toLocaleString('zh-CN')));
 await page.waitForTimeout(250);await page.screenshot({path:path.join(out,'office-income.png')});
 const paid=await page.evaluate(()=>({cash:state.career.cash,paid:state.career.product.monetization.day.paid}));
 await page.evaluate(()=>{render();ProductRevenue.advance(state.career,Career.clock(state.career).minute);});
 assert.equal(await page.evaluate(()=>state.career.cash),paid.cash);assert.equal(await page.locator('.revenue-pop').count(),0);
 // Actual save/load, not a fresh test career: no reward replay.
 await page.reload();await page.locator('[data-action="resume-game"]').click();await page.locator('.sidebar').waitFor();
 assert.equal(await page.evaluate(()=>state.career.cash),paid.cash);assert.equal(await page.locator('.revenue-pop').count(),0);
 await page.evaluate(()=>{OfficeMessages.tick=()=>{};document.querySelector('#modal').close();Career.clock(state.career).paused=false;});
 await page.waitForFunction(cash=>state.career.cash>cash,paid.cash,{timeout:25000});
 await page.evaluate(()=>{Career.clock(state.career).paused=true;persistCareer();});
 await page.waitForTimeout(150);await page.screenshot({path:path.join(out,'live-clock-income.png')});
 await page.evaluate(()=>{OfficeMessages.tick=()=>{};state.page='analytics';render();});
 assert.match(await page.locator('.revenue-panel').innerText(),/付费转化率/);
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(viewport);await page.screenshot({path:path.join(out,`analytics-${viewport.width}.png`)});
   const bounds=await page.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth,h:document.documentElement.scrollHeight,vh:innerHeight,p:document.querySelector('.analytics-page').getBoundingClientRect().bottom}));assert.ok(bounds.w<=bounds.v+1,JSON.stringify(bounds));assert.ok(bounds.h<=bounds.vh+1&&bounds.p<=bounds.vh+1,JSON.stringify(bounds));
 }
 await page.setViewportSize({width:1440,height:900});
 await page.evaluate(()=>{state.page='office';OfficeUI.showFloor(3);render();for(const a of OfficeActor.entries())a.routine.restoreAtWork();OfficeActor.advance(0);});await page.locator('[data-office="fit"]').click();
 // Both a player and a participating intern are eligible; one shared receipt per batch.
 const refs=[];
 for(let i=0;i<4;i++){
   await page.evaluate(()=>{Career.clock(state.career).paused=false;Career.clockTick(state.career,24000);Career.clock(state.career).paused=true;});
   refs.push(await page.locator('.revenue-pop').getAttribute('data-ref'));await page.waitForTimeout(60);
 }
 assert.ok(refs.includes('player'),JSON.stringify(refs));assert.ok(refs.includes('talent:0'),JSON.stringify(refs));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>{Career.clock(state.career).paused=false;Career.clockTick(state.career,24000);Career.clock(state.career).paused=true;});
 assert.equal(await page.locator('.revenue-pop').evaluate(e=>getComputedStyle(e).animationName),'none');
 // Large successful product: display +100-class real receipts, never extra animation money.
 await page.evaluate(()=>{const c=state.career;c.product.latestLaunch.users=120000;ProductRevenue.release(c,c.product);Career.clock(c).paused=false;Career.clockTick(c,24000);Career.clock(c).paused=true;});
 assert.equal(await page.locator('.revenue-big').count(),1);await page.screenshot({path:path.join(out,'large-income.png')});
 for(const viewport of [{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
   await page.setViewportSize(viewport);await page.evaluate(()=>{Career.clock(state.career).paused=false;Career.clockTick(state.career,24000);Career.clock(state.career).paused=true;});
   const safe=await page.evaluate(()=>{
     const a=document.querySelector('.revenue-pop').getBoundingClientRect(),b=document.querySelector('#office-clock-pause').getBoundingClientRect();
     return {width:document.documentElement.scrollWidth,vw:innerWidth,clear:a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right};
   });assert.ok(safe.width<=safe.vw+1);assert.ok(safe.clear);await page.screenshot({path:path.join(out,`office-${viewport.width}.png`)});
 }
 const end=await page.evaluate(()=>{
   const c=state.career,before=c.cash,s=ProductRevenue.summary(c),ops=Career.opsCost(c),wage=people.filter(p=>p.state==="已入职").reduce((n,p)=>n+p.offer.salary,0);
   // The test career has a pending launch review; close it to exercise real day-end.
   if(c.spine?.stage?.review)c.spine.stage.review.pending=false;
   const lines=Career.next(c,people);return {cash:c.cash,expected:before+s.expected-s.paid-ops-wage,lines,summary:c.revenueSummary};
 });assert.equal(end.cash,end.expected);assert.match(end.lines.join('\n'),/含白天已到账/);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,checks:'real launch, shared cash, player/intern floats, pause/save/load, metrics, day-end, reduced motion, desktop/mobile',screenshots:out}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
