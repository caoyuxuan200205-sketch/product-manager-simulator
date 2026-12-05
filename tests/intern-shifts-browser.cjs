const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await b.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 const ids=await page.evaluate(()=>{
  LeadershipCallsUI.tick=()=>{};OfficeMessages.tick=()=>{};OfficeMessages.close();document.getElementById('modal').close();const c=state.career;
  const members=people.filter(p=>!p.orgEmployee).slice(0,2);for(const p of members){p.state='已入职';p.offer={salary:200};p.joinedDay=c.day;p.mindset={morale:20,loyalty:50,burnout:0};}
  MemberWelcome.ensure(c,people);for(const m of Object.values(c.memberMeetings))m.status='completed';delete c.activeWelcomeMember;Office.ensure(c,people);Office.autoArrange(c,people,3);render();OfficeActor.ensure(c);for(const a of OfficeActor.entries())a.routine.restoreAtWork();
  document.getElementById('modal').close();const t=Career.clock(c);t.minute=1079.5;t.paused=false;Career.clockTick(c,1000);refreshOfficeClock();return members.map(p=>p.id);
 });
 await page.locator('[data-intern-leave-ok]').waitFor();assert.equal(await page.locator('#modal button').count(),1);assert.equal(await page.locator('#modal button').innerText(),'好的');
 assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),true);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#modal').evaluate(e=>e.open),true);
 const out=path.resolve('.shots/intern-shifts');fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,'departure.png')});
 await page.locator('[data-intern-leave-ok]').click();await page.waitForFunction(()=>!!document.querySelector('[data-intern-leave-ok]')&&document.getElementById('modal').open);
 assert.equal(await page.locator('#modal button').count(),1);await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'departure-mobile.png')});
 assert.ok(await page.locator('#modal').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}));
 await page.locator('[data-intern-leave-ok]').click();await page.waitForFunction(()=>!Career.clock(state.career).paused);
 assert.ok(await page.evaluate(ids=>ids.every(id=>state.career.internShifts.records[id].notified),ids));
 await page.evaluate(()=>{Career.clockPause(state.career);OfficeActor.ensure(state.career);for(const a of OfficeActor.entries())if(a.member.ref.startsWith('talent:'))OfficeActor.advance(240000,a.member.ref);persistCareer();});
 assert.ok(await page.evaluate(ids=>ids.every(id=>OfficeActor.snapshot('talent:'+id)?.phase==='away'),ids));
 await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:90000});await page.locator('#game-loading').waitFor({state:'detached'});if(await page.locator('[data-action="resume-game"]').isVisible())await page.locator('[data-action="resume-game"]').click();
 assert.ok(await page.evaluate(ids=>ids.every(id=>state.career.internShifts.records[id].notified),ids));assert.equal(await page.locator('[data-intern-leave-ok]').count(),0);
 assert.equal(await page.evaluate(()=>typeof Office3DGame),'undefined');assert.deepEqual(errors,[]);console.log('Passed: queued notices, only OK, Escape blocked, clock resumes, physical departure, mobile layout, reload dedup, 2.5D only');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
