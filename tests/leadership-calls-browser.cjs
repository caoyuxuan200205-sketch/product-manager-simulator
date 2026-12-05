const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/leadership-calls');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 // Use the real office animation loop: move the saved due time into range, no direct UI opening.
 await page.evaluate(()=>{Spine.markRead(state.career);OfficeMessages.close();const c=state.career,s=LeadershipCalls.ensure(c);s.firstMinute=Career.clock(c).minute;delete s.schedule;Career.clock(c).paused=false;persistCareer();});
 await page.locator('dialog.leadership-incoming[open]').waitFor({timeout:15000});await page.waitForTimeout(1000);
 assert.equal(await page.evaluate(()=>state.career.officeClock.paused),true);assert.equal(await page.locator('.lc-guide').count(),1);await page.screenshot({path:path.join(out,'01-first-guide.png')});
 for(let i=0;i<3;i++)await page.locator('[data-leadership="guide-next"]').click();await page.waitForTimeout(700);
 assert.equal(await page.locator('.lc-guide').count(),0);await page.screenshot({path:path.join(out,'02-incoming.png')});
 const original=await page.evaluate(()=>({id:LeadershipCalls.active(state.career).id,minute:state.career.officeClock.minute,trust:state.career.spine.boss.trust,ap:state.career.ap}));
 await page.locator('[data-leadership="defer"]').click();await page.locator('[data-leadership="history"]').waitFor();assert.equal(await page.evaluate(()=>state.career.spine.boss.trust),original.trust);
 await page.locator('[data-leadership="history"]').click();await page.locator('[data-leadership="open"]').first().click();await page.locator('.leadership-meeting .wm-options').waitFor();await page.waitForTimeout(2500);await page.screenshot({path:path.join(out,'03-meeting.png')});
 const chosen=await page.evaluate(()=>LeadershipCalls.catalog.find(e=>e.id===LeadershipCalls.active(state.career).eventId).options[0]);await page.locator('[data-leadership="choose"][data-option="0"]').click();
 assert.equal(await page.evaluate(()=>state.career.spine.boss.trust),original.trust+chosen.trust);assert.equal(await page.locator('.wm-response').count(),1);
 await page.reload();await page.locator('[data-action="resume-game"]').click({timeout:90000});await page.locator('.leadership-meeting .wm-response').waitFor({timeout:10000});assert.equal(await page.locator('[data-leadership="choose"]').count(),0);assert.equal(await page.evaluate(()=>state.career.officeClock.minute),original.minute);assert.equal(await page.evaluate(()=>state.career.ap),original.ap-(chosen.ap||0));
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>LeadershipCalls.active(state.career)),undefined);
 // Incoming and full meeting stay in the viewport on portrait and landscape screens.
 for(const view of [{width:390,height:844},{width:360,height:640},{width:844,height:390}]){await page.setViewportSize(view);await page.evaluate(()=>{const c=state.career;c.day+=2;LeadershipCalls.invite(c,people,'blame');LeadershipCallsUI.mount();});await page.waitForTimeout(800);await page.screenshot({path:path.join(out,`incoming-${view.width}.png`)});await page.evaluate(()=>{state.career.leadershipCalls.guide={step:0,done:false};LeadershipCallsUI.open(LeadershipCalls.active(state.career).id);});await page.screenshot({path:path.join(out,`guide-${view.width}.png`)});for(let n=0;n<3;n++)await page.locator('[data-leadership="guide-next"]').click();
  await page.locator('[data-leadership="accept"]').click();await page.locator('.leadership-meeting .wm-options').waitFor();const b=await page.locator('dialog').boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=view.width+1&&b.y+b.height<=view.height+1,JSON.stringify(b));await page.screenshot({path:path.join(out,`meeting-${view.width}.png`)});await page.locator('[data-leadership="choose"][data-option="1"]').click();await page.locator('.wm-footer [data-leadership="close"]').click();
 }
 assert.deepEqual(errors,[]);console.log('PASS: real clock arrival, first guide, callback, decisions, saved resume, no duplicate effects, mobile/landscape.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
