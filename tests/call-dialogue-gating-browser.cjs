const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
await page.evaluate(()=>{Spine.markRead(state.career);OfficeMessages.close();LeadershipCalls.ensure(state.career).guide.done=true;state.career.cash=5000;state.career.ap=6;});
for(const id of ['good-budget','good-intern','good-user']){
await page.evaluate(id=>{const c=state.career;c.day+=2;const p=people.find(p=>!p.orgEmployee&&!p.competitionTeamId);if(id==='background-check'){p.state='已发Offer';p.offer={salary:200,replyDay:c.day+1};}else if(id==='good-intern'){p.state='已入职';p.mindset={morale:60,burnout:20,loyalty:60};}else{c.products=[{id:'event-test',name:'效率助手',latestLaunch:{day:c.day,users:1000,retention:50,quality:70,satisfaction:60,version:'正式上线'}}];}const r=LeadershipCalls.invite(c,people,id);if(!r)throw Error('Invite failed '+id);LeadershipCallsUI.mount();},id);
await page.locator('[data-leadership="accept"]').click();await page.locator('.leadership-meeting .wm-dialogue-bubble').waitFor();
const question=page.locator('.wm-question');assert.equal(await question.getAttribute('aria-hidden'),'true');assert.equal(await page.locator('[data-leadership="choose"]:disabled').count(),3);
const before=await question.evaluate(el=>({y:el.getBoundingClientRect().y,height:el.getBoundingClientRect().height}));
if(id==='good-intern')await page.locator('.wm-dialogue-bubble').click();
if(id==='good-user'){await page.locator('.wm-dialogue-bubble').focus();await page.keyboard.press('Enter');}
await page.locator('.wm-options').waitFor();assert.equal(await page.locator('[data-leadership="choose"]:disabled').count(),0);
await page.waitForTimeout(320);const after=await question.evaluate(el=>({y:el.getBoundingClientRect().y,height:el.getBoundingClientRect().height}));assert.ok(Math.abs(before.y-after.y)<1);assert.equal(before.height,after.height);
assert.equal(await page.locator('[data-leadership="choose"]').count(),3);const text=await page.locator('.wm-options').innerText();assert.ok(text.length>30);assert.equal(await page.locator('.lc-good-news').count(),1);
if(id==='good-user'){await page.waitForTimeout(3500);fs.mkdirSync('.shots/workplace-events',{recursive:true});await page.screenshot({path:'.shots/workplace-events/good-news.png'});await page.setViewportSize({width:390,height:844});const box=await page.locator('dialog').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.width<=391);await page.screenshot({path:'.shots/workplace-events/good-news-mobile.png'});}
await page.locator('[data-leadership="choose"][data-option="0"]').click();await page.locator('.wm-response').waitFor();assert.ok((await page.locator('.wm-response').innerText()).length>40);await page.locator('.wm-footer [data-leadership="close"]').click();}
assert.deepEqual(errors,[]);console.log('PASS: choices hidden and disabled during typing; natural completion, click and keyboard skip; stable layout; decisions work.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
